"""Pydantic models for dashboard API responses."""

from __future__ import annotations

import uuid

from pydantic import BaseModel, Field


class LowStockProduct(BaseModel):
    id: uuid.UUID
    sku: str
    name: str
    quantity: int


class DashboardSummary(BaseModel):
    total_products: int = Field(ge=0)
    total_customers: int = Field(ge=0)
    total_orders: int = Field(ge=0)
    low_stock_products: list[LowStockProduct]
