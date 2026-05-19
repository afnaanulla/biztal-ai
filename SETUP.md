# SETUP.md — BiztelAI Workflow Automation System

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Python | 3.10+ | python.org |
| Node.js | 18+ | nodejs.org |
| Tesseract OCR | 5.x | See below |

---

## Step 1 — Install Tesseract OCR (Windows)

1. Download the installer from:  
   **https://github.com/UB-Mannheim/tesseract/wiki**  
   → Pick `tesseract-ocr-w64-setup-5.x.x.exe`

2. Run the installer. Use the **default install path**:  
   `C:\Program Files\Tesseract-OCR\`

3. Verify in a new terminal:
   ```
   "C:\Program Files\Tesseract-OCR\tesseract.exe" --version
   ```
   Expected: `tesseract 5.x.x`

> If you installed to a different path, update `TESSERACT_CMD` in `backend/.env`.

---

## Step 2 — Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Start dev server
uvicorn app.main:app --reload
```

Backend runs at: **http://localhost:8000**  
API docs: **http://localhost:8000/docs**

---

## Step 3 — Frontend Setup

```bash
cd frontend

# Install Node dependencies
npm install

# Start dev server
npm run dev
```

Frontend runs at: **http://localhost:3000**

---

## Environment Variables (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./biztel.db` | SQLite (dev) or Neon PostgreSQL (prod) |
| `TESSERACT_CMD` | `C:\Program Files\Tesseract-OCR\tesseract.exe` | Path to Tesseract binary |
| `UPLOAD_DIR` | `./uploads` | Where uploaded files are saved |

---

## Switching to Production (Neon PostgreSQL)

1. Uncomment the `DATABASE_URL` line in `backend/.env`
2. Fill in your Neon connection string
3. Restart the server — tables are auto-created on startup

---

## Common Issues

| Problem | Fix |
|---------|-----|
| `TesseractNotFoundError` | Check `TESSERACT_CMD` path in `.env` |
| `Database not found` | SQLite file is auto-created; check write permissions |
| CORS error in browser | Ensure backend is running on port 8000 |
| Frontend can't reach API | Check `NEXT_PUBLIC_API_URL` in `frontend/.env.local` |
