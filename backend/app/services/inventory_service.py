from __future__ import annotations

import logging

from sqlalchemy.exc import IntegrityError

from app.exceptions.domain import ConflictError, NotFoundError
from app.models.inventory import InventoryLocation, InventoryStock
from app.repositories.inventory_repository import InventoryRepository
from app.repositories.product_repository import ProductRepository
from app.schemas.inventory import LocationCreate, StockUpsert

logger = logging.getLogger(__name__)


class InventoryService:
    def __init__(self, inv_repo: InventoryRepository, product_repo: ProductRepository) -> None:
        self.inv_repo = inv_repo
        self.product_repo = product_repo

    def create_location(self, data: LocationCreate) -> InventoryLocation:
        if self.inv_repo.get_location_by_code(data.code.strip()):
            raise ConflictError(f"Location code already exists: {data.code}")
        loc = InventoryLocation(code=data.code.strip(), name=data.name.strip())
        try:
            return self.inv_repo.add_location(loc)
        except IntegrityError as e:
            logger.warning("location create integrity error: %s", e)
            raise ConflictError("Could not create location") from e

    def list_locations(self, *, page: int, page_size: int) -> tuple[list[InventoryLocation], int]:
        return self.inv_repo.list_locations(page=page, page_size=page_size)

    def upsert_stock(self, data: StockUpsert) -> InventoryStock:
        if self.product_repo.get_by_id(data.product_id) is None:
            raise NotFoundError("product", str(data.product_id))
        if self.inv_repo.get_location(data.location_id) is None:
            raise NotFoundError("inventory_location", str(data.location_id))
        try:
            return self.inv_repo.upsert_stock(data.product_id, data.location_id, data.quantity_on_hand)
        except IntegrityError as e:
            logger.warning("stock upsert integrity error: %s", e)
            raise ConflictError("Could not update stock") from e

    def list_stock(self, *, page: int, page_size: int) -> tuple[list[InventoryStock], int]:
        return self.inv_repo.list_stock(page=page, page_size=page_size)
