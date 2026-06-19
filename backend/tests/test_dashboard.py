"""Dashboard service and API tests."""

from __future__ import annotations

import uuid
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.api import deps
from app.main import app
from app.models.product import Product
from app.repositories.dashboard_repository import DashboardRepository
from app.services.dashboard_service import DashboardService


def test_dashboard_summary_from_service() -> None:
    repo = MagicMock(spec=DashboardRepository)
    repo.count_totals.return_value = {
        "total_products": 3,
        "total_customers": 2,
        "total_orders": 7,
    }
    p = Product(sku="LOW", name="Low", uom="ea", quantity=2)
    p.id = uuid.uuid4()
    repo.list_low_stock_products.return_value = [p]
    svc = DashboardService(repo)
    out = svc.summary()
    assert out.total_products == 3
    assert out.total_customers == 2
    assert out.total_orders == 7
    assert len(out.low_stock_products) == 1
    assert out.low_stock_products[0].sku == "LOW"
    assert out.low_stock_products[0].quantity == 2


def test_dashboard_summary_endpoint_with_override() -> None:
    repo = MagicMock(spec=DashboardRepository)
    repo.count_totals.return_value = {"total_products": 0, "total_customers": 0, "total_orders": 0}
    repo.list_low_stock_products.return_value = []
    svc = DashboardService(repo)
    app.dependency_overrides[deps.get_dashboard_service] = lambda: svc
    try:
        client = TestClient(app)
        r = client.get("/api/v1/dashboard/summary")
        assert r.status_code == 200
        data = r.json()
        assert data["total_products"] == 0
        assert data["low_stock_products"] == []
    finally:
        app.dependency_overrides.clear()
