from __future__ import annotations

import uuid

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import ORMModel


class ProductCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    sku: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    uom: str = Field(default="ea", max_length=32)
    quantity: int = Field(default=0, ge=0)


class ProductReplace(BaseModel):
    """Full replacement body for PUT /products/{id}."""

    model_config = ConfigDict(str_strip_whitespace=True)

    sku: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    uom: str = Field(..., min_length=1, max_length=32)
    quantity: int = Field(..., ge=0)
    is_active: bool = True


class ProductRead(ORMModel):
    id: uuid.UUID
    sku: str
    name: str
    description: str | None
    uom: str
    quantity: int
    is_active: bool
