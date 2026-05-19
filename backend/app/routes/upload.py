"""
Upload routes:
  POST /upload          – accept image/PDF, save, run AI extraction + validation, persist records
  GET  /uploads         – list all uploads with record counts
"""

import json
import logging
import os
import shutil
import uuid
from datetime import datetime
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.document import Record, Upload
from app.schemas.schemas import UploadResponse, UploadDetailResponse, RecordResponse
from app.services.gemini_service import extract_from_image
from app.services.validation import validate_record

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/uploads", tags=["uploads"])

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_TYPES = {
    "image/jpeg", "image/jpg", "image/png", "image/webp",
    "image/gif", "application/pdf",
}


def _save_file(upload: UploadFile) -> tuple[str, str, str]:
    """Save uploaded file; return (saved_path, unique_filename, file_type)."""
    content_type = upload.content_type or ""
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {content_type}")

    ext = Path(upload.filename or "file").suffix.lower() or ".jpg"
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = UPLOAD_DIR / unique_name

    with open(dest, "wb") as f:
        shutil.copyfileobj(upload.file, f)

    file_type = "pdf" if content_type == "application/pdf" else "image"
    return str(dest), unique_name, file_type


def _pdf_to_image(pdf_path: str) -> str:
    """Convert first page of a PDF to a PNG image. Returns path to the image."""
    try:
        from PIL import Image
        import io
        # Try pdf2image first
        try:
            from pdf2image import convert_from_path
            pages = convert_from_path(pdf_path, first_page=1, last_page=1, dpi=200)
            img = pages[0]
            img_path = pdf_path.replace(".pdf", "_page1.png")
            img.save(img_path, "PNG")
            return img_path
        except ImportError:
            pass

        # Fallback: try pypdfium2
        try:
            import pypdfium2 as pdfium
            doc = pdfium.PdfDocument(pdf_path)
            page = doc[0]
            bitmap = page.render(scale=2)
            pil_image = bitmap.to_pil()
            img_path = pdf_path.replace(".pdf", "_page1.png")
            pil_image.save(img_path, "PNG")
            return img_path
        except ImportError:
            pass

        raise RuntimeError("No PDF-to-image library available (install pdf2image or pypdfium2)")
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"PDF conversion failed: {e}")


@router.post("", response_model=UploadDetailResponse)
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Upload an image or PDF, run Groq Vision OCR, validate records, persist to DB.
    Returns the upload object with all extracted records.
    """
    # Save file
    file_path, unique_name, file_type = _save_file(file)

    # Create upload row (status=processing)
    db_upload = Upload(
        filename=unique_name,
        original_filename=file.filename or unique_name,
        file_path=file_path,
        file_type=file_type,
        status="processing",
    )
    db.add(db_upload)
    db.commit()
    db.refresh(db_upload)

    try:
        # Convert PDF → image if needed
        image_path = file_path
        if file_type == "pdf":
            image_path = _pdf_to_image(file_path)

        # Run AI extraction
        extracted_rows = extract_from_image(image_path)

        # Collect existing work orders for duplicate detection
        existing_work_orders = {
            r.work_order_no for r in db.query(Record.work_order_no).all() if r.work_order_no
        }

        # Persist records
        db_records = []
        for row in extracted_rows:
            confidence_scores = row.pop("confidence_scores", {})

            fields = {k: row.get(k) for k in
                      ["date", "shift", "emp_no", "opn_code", "machine_no",
                       "work_order_no", "qty_produced", "time_taken"]}

            validation_errors = validate_record(fields, confidence_scores, existing_work_orders)

            db_rec = Record(
                upload_id=db_upload.id,
                row_number=row.get("row_number", 0),
                **fields,
            )
            db_rec.set_confidence_scores(confidence_scores)
            db_rec.set_validation_errors(validation_errors)
            db.add(db_rec)

            # Add new work_order_no to set to catch duplicates within this upload
            if fields.get("work_order_no"):
                existing_work_orders.add(fields["work_order_no"])

            db_records.append(db_rec)

        db_upload.status = "done"
        db_upload.total_records = len(db_records)
        db.commit()

        # Re-query to get IDs assigned
        db.refresh(db_upload)
        for r in db_records:
            db.refresh(r)

    except Exception as e:
        logger.exception("Extraction failed for upload %d", db_upload.id)
        db_upload.status = "error"
        db_upload.error_message = str(e)
        db.commit()
        raise HTTPException(status_code=500, detail=f"Extraction failed: {e}")

    # Build response
    record_responses = []
    for r in db_records:
        record_responses.append(RecordResponse(
            id=r.id,
            upload_id=r.upload_id,
            row_number=r.row_number,
            date=r.date,
            shift=r.shift,
            emp_no=r.emp_no,
            opn_code=r.opn_code,
            machine_no=r.machine_no,
            work_order_no=r.work_order_no,
            qty_produced=r.qty_produced,
            time_taken=r.time_taken,
            confidence_scores=r.get_confidence_scores(),
            validation_errors=r.get_validation_errors(),
            is_reviewed=r.is_reviewed,
            reviewed_at=r.reviewed_at,
            created_at=r.created_at,
            avg_confidence=r.avg_confidence,
            has_errors=r.has_errors,
            has_warnings=r.has_warnings,
        ))

    return UploadDetailResponse(
        id=db_upload.id,
        filename=db_upload.filename,
        original_filename=db_upload.original_filename,
        file_path=db_upload.file_path,
        file_type=db_upload.file_type,
        status=db_upload.status,
        total_records=db_upload.total_records,
        error_message=db_upload.error_message,
        uploaded_at=db_upload.uploaded_at,
        records=record_responses,
    )


@router.get("", response_model=List[UploadResponse])
def list_uploads(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """List all uploads (paginated), most recent first."""
    uploads = (
        db.query(Upload)
        .order_by(Upload.uploaded_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return uploads
