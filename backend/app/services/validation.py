"""
Validation & business-rule engine for extracted manufacturing records.

Rules implemented:
  MISSING_FIELD        – mandatory field is empty
  INVALID_SHIFT        – shift not in {I, II, III}
  INVALID_EMP_NO       – emp_no doesn't match BT\d{4}
  INVALID_MACHINE      – machine_no doesn't match MC-\d{3} or ABC-\d{3}
  MISSING_QTY          – qty_produced is empty or dash
  INVALID_QTY          – qty_produced is not a positive integer
  INVALID_TIME         – time_taken <= 0 or > 24
  DUPLICATE_WORK_ORDER – same work_order_no already exists in DB
  LOW_CONFIDENCE       – any field has confidence < 0.7
"""

import re
from typing import Any, Dict, List, Optional

MANDATORY_FIELDS = ["date", "shift", "emp_no", "machine_no", "work_order_no"]
VALID_SHIFTS = {"I", "II", "III"}
EMP_NO_PATTERN = re.compile(r"^BT\d{4}$", re.IGNORECASE)
MACHINE_NO_PATTERN = re.compile(r"^(MC|ABC)-\d{3,}$", re.IGNORECASE)
LOW_CONFIDENCE_THRESHOLD = 0.7


def validate_record(
    fields: Dict[str, Optional[str]],
    confidence_scores: Dict[str, float],
    existing_work_orders: Optional[set] = None,
) -> List[Dict[str, Any]]:
    """
    Validate a single extracted record.

    Args:
        fields: dict of field_name -> value string (may be None/"")
        confidence_scores: dict of field_name -> confidence float 0-1
        existing_work_orders: set of work_order_no strings already in the DB
                              (pass None to skip duplicate check)

    Returns:
        List of validation finding dicts:
        {field, rule, message, severity: "error"|"warning"}
    """
    errors: List[Dict[str, Any]] = []

    def _val(field: str) -> str:
        return (fields.get(field) or "").strip()

    # ------------------------------------------------------------------
    # 1. MISSING_FIELD – mandatory fields
    # ------------------------------------------------------------------
    for field in MANDATORY_FIELDS:
        if not _val(field):
            errors.append({
                "field": field,
                "rule": "MISSING_FIELD",
                "message": f"Mandatory field '{field}' is missing or empty.",
                "severity": "error",
            })

    # ------------------------------------------------------------------
    # 2. INVALID_SHIFT
    # ------------------------------------------------------------------
    shift = _val("shift")
    if shift and shift.upper() not in VALID_SHIFTS:
        errors.append({
            "field": "shift",
            "rule": "INVALID_SHIFT",
            "message": f"Shift '{shift}' is invalid. Expected I, II, or III.",
            "severity": "error",
        })

    # ------------------------------------------------------------------
    # 3. INVALID_EMP_NO
    # ------------------------------------------------------------------
    emp_no = _val("emp_no")
    if emp_no and not EMP_NO_PATTERN.match(emp_no):
        errors.append({
            "field": "emp_no",
            "rule": "INVALID_EMP_NO",
            "message": f"Employee number '{emp_no}' does not match format BT####.",
            "severity": "warning",
        })

    # ------------------------------------------------------------------
    # 4. INVALID_MACHINE
    # ------------------------------------------------------------------
    machine_no = _val("machine_no")
    if machine_no and not MACHINE_NO_PATTERN.match(machine_no):
        errors.append({
            "field": "machine_no",
            "rule": "INVALID_MACHINE",
            "message": f"Machine number '{machine_no}' does not match MC-### or ABC-### format.",
            "severity": "warning",
        })

    # ------------------------------------------------------------------
    # 5. MISSING_QTY
    # ------------------------------------------------------------------
    qty_str = _val("qty_produced")
    if not qty_str:
        errors.append({
            "field": "qty_produced",
            "rule": "MISSING_QTY",
            "message": "Quantity produced is missing or empty.",
            "severity": "error",
        })
    else:
        # ------------------------------------------------------------------
        # 6. INVALID_QTY
        # ------------------------------------------------------------------
        try:
            qty = float(qty_str.replace(",", ""))
            if qty <= 0:
                raise ValueError
        except ValueError:
            errors.append({
                "field": "qty_produced",
                "rule": "INVALID_QTY",
                "message": f"Quantity produced '{qty_str}' is not a positive number.",
                "severity": "error",
            })

    # ------------------------------------------------------------------
    # 7. INVALID_TIME
    # ------------------------------------------------------------------
    time_str = _val("time_taken")
    if time_str:
        try:
            time_val = float(time_str.replace(",", ""))
            if time_val <= 0 or time_val > 24:
                errors.append({
                    "field": "time_taken",
                    "rule": "INVALID_TIME",
                    "message": f"Time taken '{time_str}' must be between 0 and 24 hours.",
                    "severity": "error",
                })
        except ValueError:
            errors.append({
                "field": "time_taken",
                "rule": "INVALID_TIME",
                "message": f"Time taken '{time_str}' is not a valid number.",
                "severity": "error",
            })

    # ------------------------------------------------------------------
    # 8. DUPLICATE_WORK_ORDER
    # ------------------------------------------------------------------
    work_order_no = _val("work_order_no")
    if work_order_no and existing_work_orders and work_order_no in existing_work_orders:
        errors.append({
            "field": "work_order_no",
            "rule": "DUPLICATE_WORK_ORDER",
            "message": f"Work Order '{work_order_no}' already exists in the database.",
            "severity": "warning",
        })

    # ------------------------------------------------------------------
    # 9. LOW_CONFIDENCE
    # ------------------------------------------------------------------
    for field, conf in confidence_scores.items():
        if conf < LOW_CONFIDENCE_THRESHOLD:
            errors.append({
                "field": field,
                "rule": "LOW_CONFIDENCE",
                "message": f"Field '{field}' has low confidence ({conf:.0%}). Please verify.",
                "severity": "warning",
            })

    return errors
