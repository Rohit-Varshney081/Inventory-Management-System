from __future__ import annotations

import logging
import uuid

from sqlalchemy.exc import IntegrityError

from app.exceptions.domain import ConflictError, NotFoundError
from app.models.product import Product
from app.repositories.product_repository import ProductRepository
from app.schemas.product import ProductCreate, ProductReplace

logger = logging.getLogger(__name__)


class ProductService:
    def __init__(self, repo: ProductRepository) -> None:
        self.repo = repo

    def create(self, data: ProductCreate) -> Product:
        if self.repo.get_by_sku(data.sku):
            raise ConflictError(f"SKU already exists: {data.sku}")
        product = Product(
            sku=data.sku.strip(),
            name=data.name.strip(),
            description=data.description,
            uom=data.uom.strip(),
            quantity=data.quantity,
        )
        try:
            return self.repo.add(product)
        except IntegrityError as e:
            logger.warning("product create integrity error: %s", e)
            raise ConflictError("Could not create product (constraint violation)") from e

    def replace(self, product_id: uuid.UUID, data: ProductReplace) -> Product:
        product = self.repo.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product", str(product_id))
        sku = data.sku.strip()
        existing = self.repo.get_by_sku(sku)
        if existing is not None and existing.id != product_id:
            raise ConflictError(f"SKU already exists: {sku}")
        product.sku = sku
        product.name = data.name.strip()
        product.description = data.description
        product.uom = data.uom.strip()
        product.quantity = data.quantity
        product.is_active = data.is_active
        try:
            self.repo.flush()
        except IntegrityError as e:
            logger.warning("product replace integrity error: %s", e)
            raise ConflictError("Could not update product (constraint violation)") from e
        return product

    def get(self, product_id: uuid.UUID) -> Product:
        product = self.repo.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product", str(product_id))
        return product

    def list(self, *, page: int, page_size: int, active_only: bool, search: str | None = None) -> tuple[list[Product], int]:
        return self.repo.list_all(active_only=active_only, page=page, page_size=page_size, search=search)

    def delete(self, product_id: uuid.UUID) -> None:
        product = self.repo.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product", str(product_id))
        try:
            self.repo.delete(product)
        except IntegrityError as e:
            logger.warning("product delete blocked: %s", e)
            raise ConflictError("Product is referenced by orders or inventory and cannot be deleted") from e
