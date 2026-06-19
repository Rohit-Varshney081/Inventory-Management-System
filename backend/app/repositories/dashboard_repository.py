"""Read-optimized aggregates for the dashboard (single round-trip for counts)."""

from __future__ import annotations

from sqlalchemy import Select, select, text
from sqlalchemy.orm import Session

from app.core.constants import LOW_STOCK_LIST_LIMIT, LOW_STOCK_THRESHOLD
from app.models.product import Product
from app.repositories.base import BaseRepository


class DashboardRepository(BaseRepository):
    """Dashboard queries — keep hot paths as plain SQL / tight ORM selects."""

    def __init__(self, db: Session) -> None:
        super().__init__(db)

    def count_totals(self) -> dict[str, int]:
        """One database round-trip: three heap/index-only counts on small PK tables."""
        stmt = text(
            """
            SELECT
                (SELECT COUNT(*)::bigint FROM products) AS total_products,
                (SELECT COUNT(*)::bigint FROM customers) AS total_customers,
                (SELECT COUNT(*)::bigint FROM orders) AS total_orders
            """
        )
        row = self.db.execute(stmt).mappings().one()
        return {
            "total_products": int(row["total_products"]),
            "total_customers": int(row["total_customers"]),
            "total_orders": int(row["total_orders"]),
        }

    def list_low_stock_products(
        self, *, threshold: int = LOW_STOCK_THRESHOLD, limit: int = LOW_STOCK_LIST_LIMIT
    ) -> list[Product]:
        """Active products with quantity at or below threshold (uses partial index when present)."""
        stmt: Select[tuple[Product]] = (
            select(Product)
            .where(Product.is_active.is_(True), Product.quantity <= threshold)
            .order_by(Product.quantity.asc(), Product.sku.asc())
            .limit(limit)
        )
        return list(self.db.scalars(stmt).all())
