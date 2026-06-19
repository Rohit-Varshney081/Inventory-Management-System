from __future__ import annotations

import uuid
from decimal import Decimal

from pydantic import Field

from app.schemas.common import ORMModel


class LocationCreate(ORMModel):
    code: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)


class LocationRead(ORMModel):
    id: uuid.UUID
    code: str
    name: str


class StockUpsert(ORMModel):
    product_id: uuid.UUID
    location_id: uuid.UUID
    quantity_on_hand: Decimal = Field(..., ge=0)


class StockRead(ORMModel):
    id: uuid.UUID
    product_id: uuid.UUID
    location_id: uuid.UUID
    quantity_on_hand: Decimal
    reserved_qty: Decimal
