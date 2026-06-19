"""Pydantic validation for product schemas."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.schemas.product import ProductCreate, ProductReplace


def test_product_create_quantity_must_be_non_negative() -> None:
    with pytest.raises(ValidationError) as exc:
        ProductCreate(sku="SKU1", name="Item", quantity=-1)
    assert "quantity" in str(exc.value).lower() or "greater than" in str(exc.value).lower()


def test_product_replace_quantity_must_be_non_negative() -> None:
    with pytest.raises(ValidationError):
        ProductReplace(sku="SKU1", name="Item", uom="ea", quantity=-5, is_active=True)


def test_product_create_defaults() -> None:
    p = ProductCreate(sku="  x  ", name="  Name ")
    assert p.sku == "x"
    assert p.name == "Name"
    assert p.quantity == 0
