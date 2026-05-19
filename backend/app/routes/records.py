"""
Records routes:
  GET  /records/{upload_id}        – get all records for an upload
  PUT  /records/{record_id}        – update a record (manual correction + re-validate)
  POST /records/{record_id}/approve – mark record as reviewed
"""

import json
import logging
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.document import Record, Upload
from app.schemas.schemas import RecordResponse, RecordUpdate
from app.services.validation import validate_record

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/records", tags=["records"])


def _build_record_response(r: Record) -> RecordResponse:
    return RecordResponse(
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
    )


@router.get("/{upload_id}", response_model=List[RecordResponse])
def get_records(upload_id: int, db: Session = Depends(get_db)):
    """Return all extracted records for a given upload_id, ordered by row number."""
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        raise HTTPException(status_code=404, detail=f"Upload {upload_id} not found")

    records = (
        db.query(Record)
        .filter(Record.upload_id == upload_id)
        .order_by(Record.row_number)
        .all()
    )
    return [_build_record_response(r) for r in records]


@router.put("/{record_id}", response_model=RecordResponse)
def update_record(record_id: int, payload: RecordUpdate, db: Session = Depends(get_db)):
    """
    Update a record with manually-corrected values and re-run validation.
    Confidence scores are preserved from original extraction.
    """
    record = db.query(Record).filter(Record.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Record {record_id} not found")

    # Apply updates (only non-None fields from payload)
    update_data = payload.model_dump(exclude_none=True)
    for field, value in update_data.items():
        setattr(record, field, value)

    # Re-run validation with updated field values
    fields = {
        "date": record.date,
        "shift": record.shift,
        "emp_no": record.emp_no,
        "opn_code": record.opn_code,
        "machine_no": record.machine_no,
        "work_order_no": record.work_order_no,
        "qty_produced": record.qty_produced,
        "time_taken": record.time_taken,
    }

    # Gather existing work orders (exclude self)
    existing_work_orders = {
        r.work_order_no
        for r in db.query(Record).filter(Record.id != record_id).all()
        if r.work_order_no
    }

    new_errors = validate_record(fields, record.get_confidence_scores(), existing_work_orders)
    record.set_validation_errors(new_errors)

    db.commit()
    db.refresh(record)
    return _build_record_response(record)


@router.post("/{record_id}/approve", response_model=RecordResponse)
def approve_record(record_id: int, db: Session = Depends(get_db)):
    """Mark a record as reviewed/approved."""
    record = db.query(Record).filter(Record.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Record {record_id} not found")

    record.is_reviewed = True
    record.reviewed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(record)
    return _build_record_response(record)


@router.post("/{record_id}/unapprove", response_model=RecordResponse)
def unapprove_record(record_id: int, db: Session = Depends(get_db)):
    """Revert a record back to unreviewed state."""
    record = db.query(Record).filter(Record.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Record {record_id} not found")

    record.is_reviewed = False
    record.reviewed_at = None
    db.commit()
    db.refresh(record)
    return _build_record_response(record)
