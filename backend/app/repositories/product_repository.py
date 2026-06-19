from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.product import Product
from app.repositories.base import BaseRepository


class ProductRepository(BaseRepository):
    def __init__(self, db: Session) -> None:
        super().__init__(db)

    def get_by_id(self, product_id: uuid.UUID) -> Product | None:
        return self.db.get(Product, product_id)

    def get_by_id_for_update(self, product_id: uuid.UUID) -> Product | None:
        stmt = select(Product).where(Product.id == product_id).with_for_update()
        return self.db.scalar(stmt)

    def get_by_sku(self, sku: str) -> Product | None:
        return self.db.scalar(select(Product).where(Product.sku == sku))

    def list_all(
        self,
        *,
        active_only: bool = False,
        page: int = 1,
        page_size: int = 20,
        search: str | None = None,
    ) -> tuple[list[Product], int]:
        stmt = select(Product).order_by(Product.sku)
        if active_only:
            stmt = stmt.where(Product.is_active.is_(True))
        if search and (term := search.strip()):
            pat = f"%{term}%"
            stmt = stmt.where((Product.sku.ilike(pat)) | (Product.name.ilike(pat)))
        return self.paginate(stmt, page=page, page_size=page_size)

    def add(self, product: Product) -> Product:
        self.db.add(product)
        self.db.flush()
        return product

    def flush(self) -> None:
        self.db.flush()

    def delete(self, product: Product) -> None:
        self.db.delete(product)
        self.db.flush()
