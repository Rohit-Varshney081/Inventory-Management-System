"""Dashboard business logic."""

from __future__ import annotations

from app.core.constants import LOW_STOCK_LIST_LIMIT, LOW_STOCK_THRESHOLD
from app.repositories.dashboard_repository import DashboardRepository
from app.schemas.dashboard import DashboardSummary, LowStockProduct


class DashboardService:
    def __init__(self, repo: DashboardRepository) -> None:
        self.repo = repo

    def summary(self) -> DashboardSummary:
        totals = self.repo.count_totals()
        rows = self.repo.list_low_stock_products(
            threshold=LOW_STOCK_THRESHOLD,
            limit=LOW_STOCK_LIST_LIMIT,
        )
        low = [
            LowStockProduct(id=p.id, sku=p.sku, name=p.name, quantity=p.quantity)
            for p in rows
        ]
        return DashboardSummary(
            total_products=totals["total_products"],
            total_customers=totals["total_customers"],
            total_orders=totals["total_orders"],
            low_stock_products=low,
        )
