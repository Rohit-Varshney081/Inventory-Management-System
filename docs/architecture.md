# Architecture (Phase 1)

## Layers

| Layer | Path | Role |
|-------|------|------|
| HTTP | `app/api/v1/` | Routers, status codes, thin mapping to schemas |
| DTOs | `app/schemas/` | Pydantic v2 request/response models |
| Use cases | `app/services/` | Business rules, transactions |
| Persistence | `app/repositories/` | SQLAlchemy queries |
| ORM | `app/models/` | Tables and relationships |

Cross-cutting: `app/core/` (settings, logging), `app/middleware/` (request ID), centralized handlers in `app/main.py`.

## API

Version prefix: `/api/v1`. OpenAPI at `/docs`.

## Database

PostgreSQL. Migrations via Alembic in `backend/alembic/versions/`.
