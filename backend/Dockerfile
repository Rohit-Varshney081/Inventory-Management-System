# -----------------------------------------------------------------------------
# IMS FastAPI — multi-stage, slim runtime, non-root, image-size focused
# -----------------------------------------------------------------------------
# Runtime env (examples; set in compose/Kubernetes):
#   DATABASE_URL   — SQLAlchemy URL (required for DB-backed routes)
#   LOG_LEVEL      — e.g. INFO, DEBUG
#   CORS_ORIGINS   — comma-separated list
# -----------------------------------------------------------------------------

FROM python:3.12-slim AS builder

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /build

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .
RUN pip install --upgrade pip wheel \
    && pip install --no-cache-dir -r requirements.txt

# -----------------------------------------------------------------------------
FROM python:3.12-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONPATH=/app \
    PATH="/opt/venv/bin:$PATH"

# libpq: psycopg client; no compiler or pip in final image
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 1000 ims \
    && useradd --uid 1000 --gid ims --home-dir /app --shell /usr/sbin/nologin ims

WORKDIR /app

COPY --from=builder /opt/venv /opt/venv

COPY --chown=ims:ims alembic.ini ./alembic.ini
COPY --chown=ims:ims alembic ./alembic
COPY --chown=ims:ims app ./app

USER ims

EXPOSE 8000

# Liveness: public health route (no DB required for this handler)
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
    CMD ["sh", "-c", "python -c \"import os, urllib.request; p=os.environ.get('PORT','8000'); urllib.request.urlopen('http://127.0.0.1:'+p+'/api/v1/health', timeout=4)\""]

# Override in orchestration if you need migrations first, e.g.:
#   command: sh -c "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
