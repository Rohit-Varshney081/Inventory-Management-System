# Inventory & Order Management System (IMS)

Full-stack **inventory and order management** application: **FastAPI** + **PostgreSQL** + **SQLAlchemy** + **Alembic** on the backend, **Vite** + **React** + **MUI** + **React Router** on the frontend. Designed for clear layering, API versioning, and deployment to common PaaS targets or container registries.

---

## Project overview

IMS supports day-to-day operations for **products**, **customers**, **multi-location inventory stock**, and **orders** with line items. Orders validate availability, persist totals, and integrate with inventory movements through the service layer. A **dashboard** aggregates operational metrics for quick visibility.

The codebase is structured for **software engineers** extending domains or wiring new UIs: typed Python services, repository isolation, Pydantic schemas, and a thin React data layer over a versioned REST API (`/api/v1`).

| Area | Stack |
|------|--------|
| API | Python 3.12, FastAPI, Uvicorn |
| Persistence | PostgreSQL 16, SQLAlchemy 2.x, Alembic |
| Web UI | Node 20, Vite, React, MUI, Axios, React Hook Form |
| Ops | Docker Compose, GitHub Actions (CI + optional Docker Hub publish) |

---

## Features

- **Dashboard** — Summary metrics via `/api/v1/dashboard/summary`.
- **Products** — CRUD-style management: SKU, name, description, UOM, on-hand quantity (with non-negative constraint), active flag.
- **Customers** — Directory with name, email, phone; used as order headers.
- **Orders** — Create orders from customers and products; line items with quantity, unit price, and line totals; order detail and delete flows; business rules align stock with **inventory** and product quantities where implemented in services.
- **Inventory (API)** — **Locations** and per-location **stock** (quantity on hand, reserved); upsert and listing endpoints for integrations or future UI surfaces.
- **Health** — Liveness-style endpoint for orchestrators (`/api/v1/health`).
- **Cross-cutting** — Request ID middleware, structured logging hooks, centralized exception handling, configurable **CORS**.

> **Note:** A `User` ORM model exists for future authentication; there is no login API in the current routers. See [Future enhancements](#future-enhancements).

---

## Architecture

High-level request flow: browser → REST API → services (transactions & rules) → repositories → PostgreSQL.

```mermaid
flowchart LR
  subgraph Browser
    UI["React SPA\n(Vite + MUI)"]
  end
  subgraph Backend["FastAPI app"]
    R["Routers\napp/api/v1"]
    S["Services\napp/services"]
    RE["Repositories\napp/repositories"]
    M["ORM models\napp/models"]
    R --> S --> RE --> M
  end
  subgraph Data
    DB[("PostgreSQL")]
  end
  UI -->|"JSON /api/v1"| R
  M --> DB
```

| Layer | Path | Responsibility |
|-------|------|----------------|
| HTTP | `backend/app/api/v1/` | Routers, HTTP status, mapping to Pydantic schemas |
| DTOs | `backend/app/schemas/` | Request/response models (Pydantic v2) |
| Domain / use cases | `backend/app/services/` | Business rules, unit of work / transactions |
| Persistence | `backend/app/repositories/` | SQLAlchemy queries |
| ORM | `backend/app/models/` | Tables, relationships, constraints |

Additional design notes live in **`docs/architecture.md`**.

---

## Entity–relationship model

Schema reflects SQLAlchemy models and Alembic migrations. **`users`** is defined for forward-looking auth and is not yet referenced by orders or customers.

```mermaid
erDiagram
  customers {
    uuid id PK
    string name
    string email
    string phone
    timestamptz created_at
  }
  orders {
    uuid id PK
    uuid customer_id FK
    string order_number UK
    string status
    numeric total_amount
    timestamptz created_at
    timestamptz updated_at
  }
  order_items {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    int quantity
    numeric unit_price
    numeric line_total
  }
  products {
    uuid id PK
    string sku UK
    string name
    text description
    string uom
    int quantity
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }
  inventory_locations {
    uuid id PK
    string code UK
    string name
    timestamptz created_at
  }
  inventory_stock {
    uuid id PK
    uuid product_id FK
    uuid location_id FK
    numeric quantity_on_hand
    numeric reserved_qty
    timestamptz updated_at
  }
  users {
    uuid id PK
    string email UK
    string password_hash
    string role
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }

  customers ||--o{ orders : "places"
  orders ||--|{ order_items : "lines"
  products ||--o{ order_items : "product"
  products ||--o{ inventory_stock : "product"
  inventory_locations ||--o{ inventory_stock : "location"
```

---

## Local setup

### Prerequisites

- **Docker** and **Docker Compose**, *or*
- **Python 3.12+**, **Node 20+**, and **PostgreSQL 16** (matching `docker-compose` image).

### Option A — Docker Compose (recommended)

1. Copy environment templates (optional; compose provides sensible defaults):

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

2. From the **repository root**:

   ```bash
   docker compose up --build
   ```

3. Open the **frontend** at **http://localhost:5173** (nginx in compose maps host **5173** → container **80**).

4. Open the **API docs** at **http://localhost:8000/docs** (Swagger UI).

The backend container runs **Alembic** migrations on startup, then serves the API with **Uvicorn**.

### Option B — Local processes (backend + frontend + DB)

1. Start PostgreSQL (or run only Postgres from Compose: `docker compose up postgres -d`).

2. **Backend:**

   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt -r requirements-dev.txt
   export DATABASE_URL=postgresql+psycopg2://ims:ims@localhost:5432/ims
   alembic upgrade head
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

3. **Frontend** (separate terminal):

   ```bash
   cd frontend
   npm ci
   ```

   Create **`frontend/.env`** with `VITE_API_URL=http://localhost:8000` (or leave empty and rely on the Vite dev proxy for `/api` if configured in **`vite.config.js`**).

   ```bash
   npm run dev
   ```

---

## Docker setup

| Artifact | Purpose |
|----------|---------|
| **`docker-compose.yml`** | **postgres** + **backend** (FastAPI) + **frontend** (Vite build served by nginx) |
| **`backend/Dockerfile`** | Multi-stage Python image, non-root user, health check on `/api/v1/health` |
| **`frontend/Dockerfile`** | Node build → nginx static hosting |

Useful overrides (root **`.env`** or shell):

| Variable | Role |
|----------|------|
| `POSTGRES_*` | Database user, password, database name, host port |
| `BACKEND_PORT` / `FRONTEND_PORT` | Published ports (defaults **8000** / **5173**) |
| `CORS_ORIGINS` | Comma-separated browser origins allowed by the API |
| `VITE_API_URL` | Build-time API origin for the **frontend** image (browser-visible URL) |

**CI** builds the backend image without publishing: see **`.github/workflows/ci.yml`** (`backend-image` job).

**Docker Hub** (optional): **`.github/workflows/docker-hub.yml`** pushes **`<username>/inventory-backend`** and **`<username>/inventory-frontend`** when configured. See **`docs/deployment/docker-hub.md`**.

---

## API documentation

- **Interactive OpenAPI (Swagger UI):** **`GET /docs`** on the running API (e.g. `http://localhost:8000/docs`).
- **OpenAPI JSON:** **`GET /openapi.json`**.
- **Version prefix:** all application routes are under **`/api/v1`**.

Representative route groups (see routers under **`backend/app/api/v1/`**):

| Prefix | Area |
|--------|------|
| `/api/v1/health` | Health check |
| `/api/v1/dashboard` | Dashboard summary |
| `/api/v1/products` | Products |
| `/api/v1/customers` | Customers |
| `/api/v1/inventory` | Locations and stock |
| `/api/v1/orders` | Orders and items |

---

## Deployment URLs

Replace placeholders with your real endpoints after you deploy.

| Environment | URL pattern | Notes |
|-------------|-------------|--------|
| **API (example: Render)** | `https://<your-service>.onrender.com` | Set `DATABASE_URL`, `CORS_ORIGINS`, etc. See **`docs/deployment/render.md`**. |
| **Frontend (example: Vercel)** | `https://<your-project>.vercel.app` | Root directory **`frontend`**, env **`VITE_API_URL`**. See **`docs/deployment/vercel.md`**. |
| **Docker Hub** | `https://hub.docker.com/r/<username>/inventory-backend` (and `…/inventory-frontend`) | Requires GitHub secrets **`DOCKERHUB_USERNAME`**, **`DOCKERHUB_TOKEN`**. See **`docs/deployment/docker-hub.md`**. |

Ensure **`CORS_ORIGINS`** on the backend includes every origin the browser uses (production and preview URLs).

---

## Screenshots

Screenshots are **not committed** by default. Add images under **`docs/screenshots/`** and reference them here for reviewers and hiring managers.

| Area | Suggested file |
|------|----------------|
| Dashboard | [`docs/screenshots/dashboard.png`](docs/screenshots/dashboard.png) |
| Products | [`docs/screenshots/products.png`](docs/screenshots/products.png) |
| Customers | [`docs/screenshots/customers.png`](docs/screenshots/customers.png) |
| Orders | [`docs/screenshots/orders.png`](docs/screenshots/orders.png) |
| Order detail | [`docs/screenshots/order-detail.png`](docs/screenshots/order-detail.png) |

See **`docs/screenshots/README.md`** for naming guidance. Until files exist, links may 404 in the GitHub UI; remove rows or add images before submission.

---

## Testing & quality

```bash
cd backend && source .venv/bin/activate && pytest -q
```

```bash
cd frontend && npm run lint && npm run test
```

GitHub Actions **`.github/workflows/ci.yml`** runs backend lint/tests, frontend lint/tests/build, and a non-publishing Docker build of the backend on pushes to **`main`** / **`master`** and on pull requests.

---

## Project layout (abbreviated)

```text
IMS/
├── backend/                 # FastAPI application
│   ├── app/
│   │   ├── api/v1/          # HTTP routers
│   │   ├── services/        # Business logic
│   │   ├── repositories/    # DB access
│   │   ├── models/          # SQLAlchemy models
│   │   └── schemas/         # Pydantic DTOs
│   ├── alembic/             # Migrations
│   └── Dockerfile
├── frontend/                # Vite + React SPA
│   ├── src/
│   └── Dockerfile
├── docs/
│   ├── architecture.md
│   ├── deployment/          # render, vercel, docker-hub
│   └── screenshots/         # Optional UI captures
├── docker-compose.yml
└── .github/workflows/
```

---

## Future enhancements

- **Authentication & authorization** — JWT or session-based login; wire **`User`** model to protected routes and UI gates.
- **Role-based access** — Admin vs. operator policies aligned with `User.role`.
- **Dedicated inventory UI** — Full CRUD screens for locations and stock (API already exists).
- **Auditing** — Immutable event log for stock and order changes.
- **Reporting** — Exports (CSV/PDF), date-range analytics beyond the dashboard summary.
- **Observability** — OpenTelemetry traces/metrics, structured log shipping.
- **E2E tests** — Playwright or Cypress against Compose or a preview environment.

---

## Documentation index

| Document | Topic |
|----------|--------|
| `docs/architecture.md` | Layering and API notes |
| `docs/deployment/render.md` | Backend + Postgres on Render |
| `docs/deployment/vercel.md` | Frontend on Vercel |
| `docs/deployment/docker-hub.md` | Publishing images via GitHub Actions |

---

## Contributing / submission checklist

- [ ] `.env` files stay **local**; only **`.env.example`** files are committed.
- [ ] `docker compose up --build` smoke-tested.
- [ ] Backend tests pass; frontend lint and tests pass.
- [ ] Deployment URLs and **`docs/screenshots/`** assets updated for your demo environment.
