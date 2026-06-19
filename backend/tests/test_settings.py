"""Settings helpers (e.g. Render DATABASE_URL normalization)."""

import os
from unittest import mock

from app.core.config import Settings


def test_database_url_postgres_scheme_normalized() -> None:
    s = Settings(database_url="postgres://u:p@host:5432/db")
    assert str(s.database_url).startswith("postgresql+psycopg2://")


def test_database_url_postgresql_scheme_normalized() -> None:
    s = Settings(database_url="postgresql://u:p@host:5432/db")
    assert str(s.database_url).startswith("postgresql+psycopg2://")


def test_database_url_psycopg3_prefix_upgraded_to_psycopg2() -> None:
    s = Settings(database_url="postgresql+psycopg://u:p@host:5432/db")
    assert str(s.database_url) == "postgresql+psycopg2://u:p@host:5432/db"


def test_database_url_already_psycopg2_unchanged() -> None:
    raw = "postgresql+psycopg2://u:p@host:5432/db"
    s = Settings(database_url=raw)
    assert str(s.database_url) == raw


def test_database_ssl_mode_empty_string_becomes_none() -> None:
    s = Settings(database_ssl_mode="")
    assert s.database_ssl_mode is None


def test_database_ssl_mode_preserved() -> None:
    s = Settings(database_ssl_mode="require")
    assert s.database_ssl_mode == "require"


def test_database_url_from_env_normalized() -> None:
    with mock.patch.dict(os.environ, {"DATABASE_URL": "postgres://a:b@c:1/d"}, clear=False):
        s = Settings()
        assert str(s.database_url).startswith("postgresql+psycopg2://")
