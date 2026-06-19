from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.order import Order
from app.repositories.base import BaseRepository


class OrderRepository(BaseRepository):
    def __init__(self, db: Session) -> None:
        super().__init__(db)

    def get_by_id(self, order_id: uuid.UUID, *, with_items: bool = False) -> Order | None:
        if with_items:
            stmt = select(Order).where(Order.id == order_id).options(selectinload(Order.items))
            return self.db.scalar(stmt)
        return self.db.get(Order, order_id)

    def get_by_order_number(self, order_number: str) -> Order | None:
        return self.db.scalar(select(Order).where(Order.order_number == order_number))

    def list_orders(self, *, page: int = 1, page_size: int = 20) -> tuple[list[Order], int]:
        stmt = select(Order).options(selectinload(Order.items)).order_by(Order.created_at.desc())
        return self.paginate(stmt, page=page, page_size=page_size)

    def add(self, order: Order) -> Order:
        self.db.add(order)
        self.db.flush()
        return order

    def delete(self, order: Order) -> None:
        self.db.delete(order)
        self.db.flush()
