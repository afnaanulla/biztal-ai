"""
OCR extraction service using Groq Vision API.
Model: meta-llama/llama-4-scout-17b-16e-instruct (free, vision-capable)
SDK:   groq  (pip install groq)
"""

import base64
import json
import os
import re
import logging
from pathlib import Path
from typing import Any, Dict, List, Tuple

from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL   = os.getenv("GROQ_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")

try:
    from groq import Groq
    _client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None
    _GROQ_OK = bool(_client)
except ImportError:
    _client = None
    _GROQ_OK = False
    logger.error("groq SDK not installed. Run: pip install groq")


# ── Prompt ────────────────────────────────────────────────────────────────────

EXTRACTION_PROMPT = """
You are an OCR expert for manufacturing documents.
This image contains a handwritten table called "Machine shop data".
Extract ALL filled rows. Return ONLY a raw JSON array — no markdown, no code fences.

Each element must follow this exact structure:
{
  "row_number": 1,
  "date":         {"value": "20/4/26",  "confidence": 0.95},
  "shift":        {"value": "I",        "confidence": 0.90},
  "emp_no":       {"value": "BT4710",   "confidence": 0.85},
  "opn_code":     {"value": "856430",   "confidence": 0.90},
  "machine_no":   {"value": "MC-730",   "confidence": 0.95},
  "work_order_no":{"value": "165460",   "confidence": 0.90},
  "qty_produced": {"value": "25",       "confidence": 0.95},
  "time_taken":   {"value": "4.0",      "confidence": 0.95}
}

Rules:
- confidence: 1.0=certain, 0.7=likely, 0.5=unsure, 0.0=not found
- Dash (-) or empty field → value="" confidence=0.0
- Normalize shift: 1→I, 2→II, 3→III
- Normalize machine_no to MC-XXX format (e.g. MC730 → MC-730)
- Skip completely empty rows
- Return ONLY the raw JSON array
""".strip()


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_mime(path: str) -> str:
    return {".jpg": "image/jpeg", ".jpeg": "image/jpeg",
            ".png": "image/png",  ".webp": "image/webp"
            }.get(Path(path).suffix.lower(), "image/jpeg")


def _to_data_url(path: str) -> str:
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    return f"data:{_get_mime(path)};base64,{b64}"


def _strip_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _normalise_row(raw: Dict[str, Any], index: int) -> Dict[str, Any]:
    FIELDS = ["date", "shift", "emp_no", "opn_code",
              "machine_no", "work_order_no", "qty_produced", "time_taken"]
    fields: Dict[str, str] = {}
    scores: Dict[str, float] = {}

    for field in FIELDS:
        cell = raw.get(field, {})
        if isinstance(cell, dict):
            value = str(cell.get("value", "")).strip()
            conf  = float(cell.get("confidence", 0.5))
        else:
            value = str(cell).strip() if cell else ""
            conf  = 0.5

        if value in ("-", "—", "–", "N/A", "n/a", "null", "None"):
            value, conf = "", 0.0

        if field == "shift":
            value = {"1": "I", "2": "II", "3": "III"}.get(value, value).upper()

        if field == "machine_no" and value:
            value = re.sub(r"^(MC|ABC)[-\s]?(\d+)$",
                           r"\1-\2", value, flags=re.IGNORECASE).upper()

        fields[field] = value
        scores[field] = round(min(max(conf, 0.0), 1.0), 3)

    return {"row_number": raw.get("row_number", index + 1),
            **fields, "confidence_scores": scores}


# ── Public API ────────────────────────────────────────────────────────────────

def extract_from_image(file_path: str) -> List[Dict[str, Any]]:
    if not _GROQ_OK or _client is None:
        raise RuntimeError(
            "Groq client not initialised. "
            "Check GROQ_API_KEY in backend/.env and run: pip install groq"
        )

    logger.info("Calling Groq [%s] for %s", GROQ_MODEL, file_path)

    response = _client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "image_url",
                     "image_url": {"url": _to_data_url(file_path)}},
                    {"type": "text", "text": EXTRACTION_PROMPT},
                ],
            }
        ],
        temperature=0.1,
        max_tokens=4096,
    )

    raw_text = response.choices[0].message.content or ""
    logger.debug("Groq raw (500): %s", raw_text[:500])

    clean = _strip_fences(raw_text)
    try:
        rows = json.loads(clean)
    except json.JSONDecodeError as e:
        logger.error("JSON parse failed: %s\nRaw: %s", e, raw_text[:800])
        raise ValueError(f"Groq returned invalid JSON: {e}") from e

    if not isinstance(rows, list):
        raise ValueError("Groq response is not a JSON array")

    result = [_normalise_row(r, i) for i, r in enumerate(rows)]
    logger.info("Groq extracted %d rows", len(result))
    return result
