# Deploy IMS backend to Render

This guide covers deploying the **FastAPI** service from `backend/` with **Render Postgres**, using the repo-root **`render.yaml`** Blueprint.

## Prerequisites

- GitHub (or GitLab / Bitbucket) repository connected to [Render](https://render.com).
- A **frontend origin** (for example a Render Static Site or Vercel URL) to allow in **CORS**.

## What `render.yaml` creates

| Resource | Name | Notes |
|----------|------|--------|
| **PostgreSQL** | `ims-postgres` | Free-tier DB in `oregon`; Postgres **16**. |
| **Web service** | `ims-backend` | **Docker** build from `backend/Dockerfile`; **starter** plan (Docker web services need a paid instance type on Render). |

Adjust `region`, `plan`, and names in `render.yaml` to match your account and budget.

## PostgreSQL setup

1. **Blueprint (recommended)**  
   When you apply `render.yaml`, Render creates `ims-postgres` and injects **`DATABASE_URL`** into `ims-backend` via `fromDatabase.property: connectionString`.

2. **Manual**  
   Create a **PostgreSQL** instance in the Render dashboard, then on the web service add:

   - **`DATABASE_URL`**: paste the **Internal Database URL** (preferred for the web service in the same region) or **External** URL if required.

3. **URL scheme for this app**  
   Render often provides `postgres://` or `postgresql://…` without a SQLAlchemy driver prefix. The backend normalizes these to **`postgresql+psycopg2://…`** in `app/core/config.py` so **SQLAlchemy + psycopg2** are used explicitly.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| **`DATABASE_URL`** | Yes | Linked from the Render Postgres **connectionString** in Blueprint, or set manually. |
| **`DATABASE_SSL_MODE`** | No | If the URL has no `sslmode`, set to **`require`** for TLS to managed Postgres (same effect as appending `?sslmode=require` safely). |
| **`LOG_LEVEL`** | No | Default `INFO`. |
| **`CORS_ORIGINS`** | Yes for browser clients | Comma-separated list of allowed **origins** (scheme + host + port). Must include your SPA URL, e.g. `https://my-app.onrender.com`. No trailing slash. |
| **`PORT`** | Set by Render | Injected at runtime; **`backend/start.sh`** passes it to Uvicorn (`${PORT:-8000}`). Do not set manually unless you know what you are doing. |

Optional: copy `backend/.env.example` for local development; production values live in the Render service **Environment** tab.

## Deployment steps

1. **Push** this repository (including `render.yaml`) to your Git host.
2. In Render: **New** → **Blueprint** → select the repository → confirm **`render.yaml`** path (repo root).
3. Review generated resources (`ims-postgres`, `ims-backend`) and **edit**:
   - **`CORS_ORIGINS`** → your real frontend URL(s).
   - **`plan`** if you need a different instance type.
4. **Apply** the Blueprint and wait for the first **build** and **deploy**.
5. Open the web service URL (e.g. `https://ims-backend.onrender.com`) and verify:
   - `GET /api/v1/health` → `{"status":"ok"}`
   - `GET /docs` → Swagger UI
6. **Frontend**: set **`VITE_API_URL`** at build time to the public backend URL (e.g. `https://ims-backend.onrender.com`) so the browser calls the correct API.

### Migrations

On each container start, the image **`CMD`** runs **`backend/start.sh`**, which runs **`alembic upgrade head`** then **`exec uvicorn`** (see `backend/Dockerfile`). **`PORT`** is honored for hosting platforms like Render.

If you later move migrations to Render’s **pre-deploy command**, remember it is **only available on paid web services** and runs in a separate environment—many teams keep migrations in the container start script instead.

## Troubleshooting

### Build fails (Docker)

- Confirm **`dockerfilePath`** (`./backend/Dockerfile`) and **`dockerContext`** (`./backend`) match your repo layout.
- Check build logs for missing files; context must include `requirements.txt`, `app/`, and `alembic/`.

### Deploy fails: database connection

- Ensure **`DATABASE_URL`** is set and the web service and database are in a compatible **region**.
- Prefer the **internal** URL for the API service when both are on Render.
- If you see SSL errors, use the connection string Render provides (often includes `sslmode=require`); psycopg2 generally accepts query params on the URL.

### `CORS` errors in the browser

- **`CORS_ORIGINS`** must **exactly** match the page origin (including `https` vs `http` and port).
- After changing env vars, **restart** or trigger a **manual deploy** so Uvicorn picks up new settings.

### Health check / service unavailable

- Render health checks use **`healthCheckPath`**: `/api/v1/health` (no DB required).
- Cold starts on free/low tiers can exceed default thresholds; increase **health check grace** in the dashboard if needed.

### Migrations not applied

- Inspect deploy logs for `alembic upgrade head` errors (e.g. locked DB, bad URL).
- Run `alembic current` locally against a copy of the production URL (careful with production data) to debug revision mismatch.

### Wrong SQLAlchemy driver error

- If you bypass the normalizer and set `DATABASE_URL` manually, use **`postgresql+psycopg2://`** for this codebase.

## Related files

- `render.yaml` — Blueprint definition.
- `backend/Dockerfile` — production image (non-root, health check uses **`PORT`** when set).
- `backend/.env.example` — local env template.
- `docs/deployment/vercel.md` — deploy the React (Vite) frontend to Vercel and set **`CORS_ORIGINS`** to match.
- `docs/deployment/docker-hub.md` — publish **`inventory-backend`** / **`inventory-frontend`** images via GitHub Actions.
