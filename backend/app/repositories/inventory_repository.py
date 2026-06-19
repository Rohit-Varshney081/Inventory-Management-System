from __future__ import annotations

import uuid
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.inventory import InventoryLocation, InventoryStock
from app.repositories.base import BaseRepository


class InventoryRepository(BaseRepository):
    def __init__(self, db: Session) -> None:
        super().__init__(db)

    def get_location(self, location_id: uuid.UUID) -> InventoryLocation | None:
        return self.db.get(InventoryLocation, location_id)

    def get_location_by_code(self, code: str) -> InventoryLocation | None:
        return self.db.scalar(select(InventoryLocation).where(InventoryLocation.code == code))

    def list_locations(self, *, page: int = 1, page_size: int = 50) -> tuple[list[InventoryLocation], int]:
        stmt = select(InventoryLocation).order_by(InventoryLocation.code)
        return self.paginate(stmt, page=page, page_size=page_size)

    def add_location(self, loc: InventoryLocation) -> InventoryLocation:
        self.db.add(loc)
        self.db.flush()
        return loc

    def get_stock_for_update(self, product_id: uuid.UUID, location_id: uuid.UUID) -> InventoryStock | None:
        stmt = (
            select(InventoryStock)
            .where(InventoryStock.product_id == product_id, InventoryStock.location_id == location_id)
            .with_for_update()
        )
        return self.db.scalar(stmt)

    def get_stock(self, product_id: uuid.UUID, location_id: uuid.UUID) -> InventoryStock | None:
        return self.db.scalar(
            select(InventoryStock).where(
                InventoryStock.product_id == product_id,
                InventoryStock.location_id == location_id,
            )
        )

    def list_stock(self, *, page: int = 1, page_size: int = 50) -> tuple[list[InventoryStock], int]:
        stmt = select(InventoryStock).order_by(InventoryStock.updated_at.desc())
        return self.paginate(stmt, page=page, page_size=page_size)

    def upsert_stock(self, product_id: uuid.UUID, location_id: uuid.UUID, quantity: Decimal) -> InventoryStock:
        row = self.get_stock(product_id, location_id)
        if row is None:
            row = InventoryStock(product_id=product_id, location_id=location_id, quantity_on_hand=quantity)
            self.db.add(row)
        else:
            row.quantity_on_hand = quantity
        self.db.flush()
        return row
