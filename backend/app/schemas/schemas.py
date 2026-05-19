"""
Pydantic schemas for request/response validation.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Shared / nested schemas
# ---------------------------------------------------------------------------

class ConfidenceScores(BaseModel):
    date: Optional[float] = None
    shift: Optional[float] = None
    emp_no: Optional[float] = None
    opn_code: Optional[float] = None
    machine_no: Optional[float] = None
    work_order_no: Optional[float] = None
    qty_produced: Optional[float] = None
    time_taken: Optional[float] = None


class ValidationError(BaseModel):
    field: str
    rule: str
    message: str
    severity: str  # "error" | "warning"


# ---------------------------------------------------------------------------
# Record schemas
# ---------------------------------------------------------------------------

class RecordBase(BaseModel):
    row_number: int
    date: Optional[str] = None
    shift: Optional[str] = None
    emp_no: Optional[str] = None
    opn_code: Optional[str] = None
    machine_no: Optional[str] = None
    work_order_no: Optional[str] = None
    qty_produced: Optional[str] = None
    time_taken: Optional[str] = None


class RecordCreate(RecordBase):
    upload_id: int
    confidence_scores: Optional[Dict[str, float]] = None
    validation_errors: Optional[List[Dict[str, Any]]] = None


class RecordUpdate(BaseModel):
    """Payload for manual correction of a record."""
    date: Optional[str] = None
    shift: Optional[str] = None
    emp_no: Optional[str] = None
    opn_code: Optional[str] = None
    machine_no: Optional[str] = None
    work_order_no: Optional[str] = None
    qty_produced: Optional[str] = None
    time_taken: Optional[str] = None


class RecordResponse(RecordBase):
    id: int
    upload_id: int
    confidence_scores: Optional[Dict[str, float]] = None
    validation_errors: Optional[List[Dict[str, Any]]] = None
    is_reviewed: bool
    reviewed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    avg_confidence: float = 0.0
    has_errors: bool = False
    has_warnings: bool = False

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Upload schemas
# ---------------------------------------------------------------------------

class UploadResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_path: str
    file_type: str
    status: str
    total_records: int
    error_message: Optional[str] = None
    uploaded_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UploadDetailResponse(UploadResponse):
    records: List[RecordResponse] = []


# ---------------------------------------------------------------------------
# Dashboard schemas
# ---------------------------------------------------------------------------

class ShiftSummaryItem(BaseModel):
    shift: str
    count: int
    total_qty: float


class MachineSummaryItem(BaseModel):
    machine_no: str
    count: int
    total_qty: float
    avg_time: float


class DailySummaryItem(BaseModel):
    date: str
    count: int
    total_qty: float


class ValidationErrorBreakdownItem(BaseModel):
    rule: str
    count: int


class DashboardStats(BaseModel):
    total_uploads: int
    total_records: int
    validated_records: int   # records with no errors
    failed_records: int      # records with ≥1 error
    avg_confidence: float
    shift_summary: List[ShiftSummaryItem]
    machine_summary: List[MachineSummaryItem]
    daily_summary: List[DailySummaryItem]
    validation_error_breakdown: List[ValidationErrorBreakdownItem]
