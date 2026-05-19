"""
BiztelAI Workflow Automation System – FastAPI entry point.
"""

import logging
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database.database import engine, Base

# Import all models so SQLAlchemy sees them before create_all
from app.models.document import Upload, Record  # noqa: F401

from app.routes.upload import router as upload_router
from app.routes.records import router as records_router
from app.routes.dashboard import router as dashboard_router
from app.routes.debug import router as debug_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create all tables
Base.metadata.create_all(bind=engine)
logger.info("Database tables created / verified.")

app = FastAPI(
    title="BiztelAI Workflow Automation System",
    description="AI-powered digitisation of handwritten manufacturing documents.",
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# CORS – allow frontend dev server and production origins
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Static file serving for uploaded documents (so frontend can preview them)
# ---------------------------------------------------------------------------
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/files", StaticFiles(directory=str(UPLOAD_DIR)), name="files")

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(upload_router)
app.include_router(records_router)
app.include_router(dashboard_router)
app.include_router(debug_router)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/", tags=["health"])
def health():
    return {"status": "ok", "message": "BiztelAI Backend Running"}


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}