from __future__ import annotations

from functools import lru_cache

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "IMS API"
    database_url: str = Field(
        default="postgresql+psycopg://ims:ims@localhost:5432/ims",
        description="SQLAlchemy database URL (sync psycopg3)",
    )
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url_for_psycopg(cls, v: object) -> object:
        """Render/Heroku-style URLs often use postgres:// or postgresql:// without a driver."""
        if not isinstance(v, str):
            return v
        s = v.strip()
        if s.startswith("postgresql+psycopg://"):
            return s
        if s.startswith("postgres://"):
            return "postgresql+psycopg://" + s.removeprefix("postgres://")
        if s.startswith("postgresql://"):
            return "postgresql+psycopg://" + s.removeprefix("postgresql://")
        return s

    @field_validator("log_level")
    @classmethod
    def log_level_upper(cls, v: str) -> str:
        return v.upper()

    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
