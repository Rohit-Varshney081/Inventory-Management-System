"""SQLAlchemy engine and session factory (PostgreSQL)."""

from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings

_settings = get_settings()

engine_kwargs: dict[str, object] = {"pool_pre_ping": True}
if _settings.database_ssl_mode:
    engine_kwargs["connect_args"] = {"sslmode": _settings.database_ssl_mode}

engine = create_engine(_settings.database_url, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
