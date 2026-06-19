from __future__ import annotations

from typing import Any, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

ModelT = TypeVar("ModelT")


class BaseRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def paginate(self, stmt: Select[Any], *, page: int, page_size: int) -> tuple[list[Any], int]:
        page = max(page, 1)
        page_size = min(max(page_size, 1), 100)
        subq = stmt.order_by(None).limit(None).offset(None).subquery()
        count_stmt = select(func.count()).select_from(subq)
        total = self.db.scalar(count_stmt) or 0
        rows = list(self.db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).unique().all())
        return rows, int(total)
