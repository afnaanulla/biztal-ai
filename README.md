# BiztelAI Workflow Automation System

AI-powered web application to digitise handwritten manufacturing documents into structured, reviewable operational records.

---

## Architecture Overview

```
biztel-ai/
├── backend/          FastAPI + SQLAlchemy + Groq Vision AI
│   ├── app/
│   │   ├── database/     SQLite (dev) / Neon PostgreSQL (prod)
│   │   ├── models/       ORM models (Upload, Record)
│   │   ├── schemas/      Pydantic request/response schemas
│   │   ├── routes/       upload.py | records.py | dashboard.py | debug.py
│   │   ├── services/     gemini_service.py (Groq) | validation.py
│   │   └── main.py       FastAPI app entry point
│   └── requirements.txt
└── frontend/         Next.js 16 + Tailwind CSS v4 + Recharts
    └── src/app/      Pages: Dashboard, Upload, Review, History
```

### Data Flow

```
User uploads image/PDF
       ↓
File saved to disk (/uploads)
       ↓
Groq Vision AI (llama-4-scout) → structured JSON rows + confidence scores
       ↓
Validation engine (9 business rules) → error/warning list
       ↓
Records persisted to DB (Upload + Records tables)
       ↓
Frontend: Review page – editable table with confidence badges
       ↓
User corrects → re-validation → approve → dashboard analytics
```

---

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+
- A free Groq API key → [console.groq.com](https://console.groq.com)

### Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit backend/.env and set your GROQ_API_KEY

# Start dev server
uvicorn app.main:app --reload --port 8000
```

The backend will be available at `http://localhost:8000`.  
Interactive API docs: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install

# Configure environment
# Create frontend/.env.local with:
# NEXT_PUBLIC_API_URL=http://localhost:8000

npm run dev
```

Frontend runs at `http://localhost:3000`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable        | Description                                           | Default                      |
|-----------------|-------------------------------------------------------|------------------------------|
| `GROQ_API_KEY`  | Groq API key — required for AI extraction            | –                            |
| `GROQ_MODEL`    | Groq vision model to use                             | `meta-llama/llama-4-scout-17b-16e-instruct` |
| `DATABASE_URL`  | SQLAlchemy DB URL                                     | `sqlite:///./biztel.db`      |
| `UPLOAD_DIR`    | Directory to store uploaded files                     | `./uploads`                  |

### Frontend (`frontend/.env.local`)

| Variable              | Description                              | Default                     |
|-----------------------|------------------------------------------|-----------------------------|
| `NEXT_PUBLIC_API_URL` | URL of the backend API                  | `http://localhost:8000`     |

---

## API Endpoints

| Method | Path                              | Description                          |
|--------|-----------------------------------|--------------------------------------|
| POST   | `/uploads`                        | Upload document, run AI extraction   |
| GET    | `/uploads`                        | List all uploads                     |
| GET    | `/records/{upload_id}`            | Get records for an upload            |
| PUT    | `/records/{record_id}`            | Update (manually correct) a record   |
| POST   | `/records/{record_id}/approve`    | Mark record as reviewed              |
| POST   | `/records/{record_id}/unapprove`  | Revert to unreviewed                 |
| GET    | `/dashboard/stats`                | Aggregated dashboard analytics       |
| GET    | `/files/{filename}`               | Serve original uploaded file         |
| GET    | `/debug/info`                     | Show AI provider config (diagnostics)|

---

## Validation Rules

| Rule                  | Severity | Description                                        |
|-----------------------|----------|----------------------------------------------------|
| `MISSING_FIELD`       | Error    | Mandatory field (date/shift/emp_no/machine/WO) missing |
| `INVALID_SHIFT`       | Error    | Shift not in {I, II, III}                         |
| `INVALID_EMP_NO`      | Warning  | emp_no doesn't match `BT####`                     |
| `INVALID_MACHINE`     | Warning  | machine_no doesn't match `MC-###` or `ABC-###`    |
| `MISSING_QTY`         | Error    | Quantity produced is empty                         |
| `INVALID_QTY`         | Error    | Quantity is not a positive number                 |
| `INVALID_TIME`        | Error    | Time taken is ≤0 or >24                          |
| `DUPLICATE_WORK_ORDER`| Warning  | Same work order already exists in DB              |
| `LOW_CONFIDENCE`      | Warning  | Any field AI confidence < 70%                     |

---

## Assumptions & Trade-offs

- **Confidence scoring** is model-self-reported per field; actual accuracy depends on image quality.
- **Date format** is stored as extracted string (not parsed) for flexibility with handwritten formats.
- **SQLite in dev** avoids setup friction; switch to Neon by changing only `DATABASE_URL`.
- **PDF support** requires `pdf2image` + Poppler or `pypdfium2` (optional — install as needed).
- **Duplicate detection** runs across the entire DB at upload time, and also within the same batch.

---

## Deployment

### Backend — Render.com

1. Create a new **Web Service** pointing to this repo with root dir `backend`
2. Build command: `pip install -r requirements.txt`
3. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set env vars in Render dashboard: `GROQ_API_KEY`, `DATABASE_URL` (Neon PostgreSQL recommended)

### Frontend — Vercel

1. Import the repo on Vercel, set root dir to `frontend`
2. Set env var: `NEXT_PUBLIC_API_URL=https://your-backend.onrender.com`
3. Deploy — Vercel handles Next.js builds automatically

> See `render.yaml` for full Render configuration.
