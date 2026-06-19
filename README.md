# Inventory & Order Management System (Phase 1)

Full-stack scaffold: **FastAPI** + **PostgreSQL** + **SQLAlchemy** + **Alembic** (backend) and **Vite** + **React** + **MUI** (frontend), runnable with **Docker Compose**.

## Prerequisites

- Docker and Docker Compose, or local Python 3.12+ / Node 20+ with PostgreSQL 16.

## Quick start (Docker)

1. Copy environment examples (optional; compose defaults work for local dev):

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

2. From the repository root:

   ```bash
   docker compose up --build
   ```

3. Open **http://localhost:5173** (frontend) and **http://localhost:8000/docs** (OpenAPI).

The backend runs **Alembic migrations** on startup, then **Uvicorn**.

## Local development (without Docker for app code)

1. Start PostgreSQL (or use `docker compose up postgres -d` only).

2. Backend:

   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt -r requirements-dev.txt
   export DATABASE_URL=postgresql+psycopg2://ims:ims@localhost:5432/ims
   alembic upgrade head
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

3. Frontend (separate terminal):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Use `frontend/.env` with `VITE_API_URL=http://localhost:8000`. Vite proxies `/api` to the backend in dev.

## API versioning

All application routes are under **`/api/v1`**.

## Tests

```bash
cd backend && source .venv/bin/activate && pytest -q
```

## Project layout

See `docs/architecture.md` for layers (API → services → repositories → models) and design notes.
