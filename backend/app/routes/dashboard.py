"""
Dashboard route:
  GET /dashboard/stats – aggregated operational analytics
"""

import json
import logging
from collections import defaultdict
from typing import Any, Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.document import Record, Upload
from app.schemas.schemas import (
    DailySummaryItem,
    DashboardStats,
    MachineSummaryItem,
    ShiftSummaryItem,
    ValidationErrorBreakdownItem,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _safe_float(val: str) -> float:
    try:
        return float((val or "").replace(",", ""))
    except (ValueError, AttributeError):
        return 0.0


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)):
    """
    Return aggregated analytics for the dashboard:
    - Total uploads, records, pass/fail counts, avg confidence
    - Shift-wise, machine-wise, daily summaries
    - Validation error breakdown
    """
    all_uploads = db.query(Upload).all()
    all_records = db.query(Record).all()

    total_uploads = len(all_uploads)
    total_records = len(all_records)

    # Pass/fail
    failed_records = 0
    validated_records = 0
    confidence_sum = 0.0
    confidence_count = 0

    # Aggregation buckets
    shift_bucket: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"count": 0, "total_qty": 0.0})
    machine_bucket: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "total_qty": 0.0, "total_time": 0.0}
    )
    daily_bucket: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"count": 0, "total_qty": 0.0})
    error_breakdown: Dict[str, int] = defaultdict(int)

    for rec in all_records:
        errors = rec.get_validation_errors()
        has_err = any(e.get("severity") == "error" for e in errors)
        if has_err:
            failed_records += 1
        else:
            validated_records += 1

        # Count validation rule occurrences
        for err in errors:
            error_breakdown[err.get("rule", "UNKNOWN")] += 1

        # Confidence
        scores = rec.get_confidence_scores()
        if scores:
            avg_c = sum(scores.values()) / len(scores)
            confidence_sum += avg_c
            confidence_count += 1

        # Shift summary
        shift = (rec.shift or "Unknown").strip().upper() or "Unknown"
        qty = _safe_float(rec.qty_produced)
        shift_bucket[shift]["count"] += 1
        shift_bucket[shift]["total_qty"] += qty

        # Machine summary
        machine = (rec.machine_no or "Unknown").strip() or "Unknown"
        time_val = _safe_float(rec.time_taken)
        machine_bucket[machine]["count"] += 1
        machine_bucket[machine]["total_qty"] += qty
        machine_bucket[machine]["total_time"] += time_val

        # Daily summary
        date_key = (rec.date or "Unknown").strip() or "Unknown"
        daily_bucket[date_key]["count"] += 1
        daily_bucket[date_key]["total_qty"] += qty

    avg_confidence = round(confidence_sum / confidence_count, 4) if confidence_count else 0.0

    # Build shift summary (sorted by shift order I → II → III → others)
    shift_order = {"I": 0, "II": 1, "III": 2}
    shift_summary = [
        ShiftSummaryItem(
            shift=k,
            count=v["count"],
            total_qty=round(v["total_qty"], 2),
        )
        for k, v in shift_bucket.items()
    ]
    shift_summary.sort(key=lambda x: shift_order.get(x.shift, 99))

    # Machine summary sorted by count desc
    machine_summary = [
        MachineSummaryItem(
            machine_no=k,
            count=v["count"],
            total_qty=round(v["total_qty"], 2),
            avg_time=round(v["total_time"] / v["count"], 3) if v["count"] else 0.0,
        )
        for k, v in machine_bucket.items()
    ]
    machine_summary.sort(key=lambda x: x.count, reverse=True)

    # Daily summary sorted by date
    daily_summary = [
        DailySummaryItem(
            date=k,
            count=v["count"],
            total_qty=round(v["total_qty"], 2),
        )
        for k, v in daily_bucket.items()
    ]
    daily_summary.sort(key=lambda x: x.date)

    # Validation error breakdown sorted by count desc
    validation_error_breakdown = [
        ValidationErrorBreakdownItem(rule=rule, count=count)
        for rule, count in sorted(error_breakdown.items(), key=lambda x: -x[1])
    ]

    return DashboardStats(
        total_uploads=total_uploads,
        total_records=total_records,
        validated_records=validated_records,
        failed_records=failed_records,
        avg_confidence=avg_confidence,
        shift_summary=shift_summary,
        machine_summary=machine_summary,
        daily_summary=daily_summary,
        validation_error_breakdown=validation_error_breakdown,
    )
