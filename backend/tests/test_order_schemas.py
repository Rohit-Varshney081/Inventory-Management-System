"""OrderCreate schema validation."""

from __future__ import annotations

import uuid

import pytest
from pydantic import ValidationError

from app.schemas.order import OrderCreate, OrderItemCreate


def test_order_create_requires_items() -> None:
    with pytest.raises(ValidationError):
        OrderCreate(customer_id=uuid.uuid4(), items=[])


def test_order_item_quantity_positive() -> None:
    with pytest.raises(ValidationError):
        OrderItemCreate(product_id=uuid.uuid4(), quantity=0, unit_price=1)
