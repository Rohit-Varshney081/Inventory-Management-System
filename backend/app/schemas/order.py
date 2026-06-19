from __future__ import annotations

import uuid
from decimal import Decimal

from pydantic import Field, field_validator

from app.schemas.common import ORMModel


class OrderItemCreate(ORMModel):
    product_id: uuid.UUID
    quantity: int = Field(..., gt=0)
    unit_price: Decimal = Field(..., ge=0)


class OrderCreate(ORMModel):
    customer_id: uuid.UUID
    items: list[OrderItemCreate] = Field(default_factory=list)

    @field_validator("items")
    @classmethod
    def at_least_one_item(cls, v: list[OrderItemCreate]) -> list[OrderItemCreate]:
        if not v:
            raise ValueError("Order must include at least one line item")
        return v


class OrderItemRead(ORMModel):
    id: uuid.UUID
    product_id: uuid.UUID
    quantity: int
    unit_price: Decimal
    line_total: Decimal


class OrderRead(ORMModel):
    id: uuid.UUID
    customer_id: uuid.UUID
    order_number: str
    status: str
    total_amount: Decimal
    items: list[OrderItemRead] = Field(default_factory=list)
