from __future__ import annotations

from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "IMS API"
    database_url: str = Field(
        default="postgresql+psycopg2://ims:ims@localhost:5432/ims",
        description="SQLAlchemy URL (psycopg2). Plain postgresql:// is rewritten to postgresql+psycopg2:// for an explicit driver.",
    )
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    database_ssl_mode: str | None = Field(
        default=None,
        description="If set (e.g. require), passed as connect_arg sslmode (psycopg2). Use require for managed Postgres when not already in DATABASE_URL.",
    )

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url_for_psycopg2(cls, v: object) -> object:
        """Normalize Render-style URLs to the psycopg2 SQLAlchemy dialect."""
        if not isinstance(v, str):
            return v
        s = v.strip()
        if s.startswith("postgresql+psycopg2://"):
            return s
        if s.startswith("postgresql+psycopg://"):
            return "postgresql+psycopg2://" + s.removeprefix("postgresql+psycopg://")
        if s.startswith("postgres://"):
            return "postgresql+psycopg2://" + s.removeprefix("postgres://")
        if s.startswith("postgresql://"):
            return "postgresql+psycopg2://" + s.removeprefix("postgresql://")
        return s

    @field_validator("database_ssl_mode", mode="before")
    @classmethod
    def empty_database_ssl_mode_to_none(cls, v: object) -> object:
        if v is None or (isinstance(v, str) and not v.strip()):
            return None
        return v

    @field_validator("log_level")
    @classmethod
    def log_level_upper(cls, v: str) -> str:
        return v.upper()

    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
