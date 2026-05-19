# SETUP.md — BiztelAI Workflow Automation System

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Python | 3.10+ | python.org |
| Node.js | 18+ | nodejs.org |
| Groq API Key | - | console.groq.com |

---

## Step 1 — Get Groq API Key

1. Go to **https://console.groq.com/keys**
2. Create an API key.
3. Save it for the Backend `.env` setup.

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
| `GROQ_API_KEY` | - | Groq API Key for OCR extraction |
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
| `Groq API Error` | Check `GROQ_API_KEY` in `.env` |
| `Database not found` | SQLite file is auto-created; check write permissions |
| CORS error in browser | Ensure backend is running on port 8000 |
| Frontend can't reach API | Check `NEXT_PUBLIC_API_URL` in `frontend/.env.local` |
