"""
SQLAlchemy ORM models for the BiztelAI Workflow Automation System.

Tables:
  - uploads  : one row per uploaded file
  - records  : one extracted row per record in the uploaded document
"""

import json
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.database import Base


# ---------------------------------------------------------------------------
# Upload
# ---------------------------------------------------------------------------

class Upload(Base):
    __tablename__ = "uploads"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_type = Column(String(50), nullable=False, default="image")   # "image" | "pdf"
    status = Column(String(50), nullable=False, default="processing")  # processing | done | error
    total_records = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    records = relationship("Record", back_populates="upload", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# Record
# ---------------------------------------------------------------------------

class Record(Base):
    __tablename__ = "records"

    id = Column(Integer, primary_key=True, index=True)
    upload_id = Column(Integer, ForeignKey("uploads.id", ondelete="CASCADE"), nullable=False, index=True)
    row_number = Column(Integer, nullable=False)

    # Extracted fields – store raw string values for flexibility
    date = Column(String(50), nullable=True)
    shift = Column(String(10), nullable=True)
    emp_no = Column(String(50), nullable=True)
    opn_code = Column(String(50), nullable=True)
    machine_no = Column(String(50), nullable=True)
    work_order_no = Column(String(50), nullable=True)
    qty_produced = Column(String(50), nullable=True)
    time_taken = Column(String(50), nullable=True)

    # Confidence scores stored as JSON string, e.g.
    # {"date": 0.95, "shift": 0.9, ...}
    confidence_scores = Column(Text, nullable=True)

    # Validation errors stored as JSON list of dicts, e.g.
    # [{"field": "shift", "rule": "INVALID_SHIFT", "message": "...", "severity": "error"}]
    validation_errors = Column(Text, nullable=True)

    # Review workflow
    is_reviewed = Column(Boolean, default=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    upload = relationship("Upload", back_populates="records")

    # ---- helpers --------------------------------------------------------

    def get_confidence_scores(self) -> dict:
        if self.confidence_scores:
            try:
                return json.loads(self.confidence_scores)
            except Exception:
                return {}
        return {}

    def get_validation_errors(self) -> list:
        if self.validation_errors:
            try:
                return json.loads(self.validation_errors)
            except Exception:
                return []
        return []

    def set_confidence_scores(self, scores: dict):
        self.confidence_scores = json.dumps(scores)

    def set_validation_errors(self, errors: list):
        self.validation_errors = json.dumps(errors)

    @property
    def min_confidence(self) -> float:
        scores = self.get_confidence_scores()
        if not scores:
            return 0.0
        return min(scores.values())

    @property
    def avg_confidence(self) -> float:
        scores = self.get_confidence_scores()
        if not scores:
            return 0.0
        return sum(scores.values()) / len(scores)

    @property
    def has_errors(self) -> bool:
        errors = self.get_validation_errors()
        return any(e.get("severity") == "error" for e in errors)

    @property
    def has_warnings(self) -> bool:
        errors = self.get_validation_errors()
        return any(e.get("severity") == "warning" for e in errors)