"""Order API: insufficient stock returns 400."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.api import deps
from app.exceptions.domain import InsufficientStockError
from app.main import app


class _FlakyOrders:
    def create(self, payload: object):
        raise InsufficientStockError("not enough", details={"product_id": "x", "required": 1, "available": 0})

    def get(self, order_id: uuid.UUID):
        raise NotImplementedError

    def list(self, *, page: int, page_size: int):
        raise NotImplementedError

    def delete(self, order_id: uuid.UUID) -> None:
        raise NotImplementedError


def test_post_order_insufficient_stock_returns_400() -> None:
    app.dependency_overrides[deps.get_order_service] = lambda: _FlakyOrders()
    try:
        client = TestClient(app)
        r = client.post(
            "/api/v1/orders",
            json={
                "customer_id": str(uuid.uuid4()),
                "items": [
                    {
                        "product_id": str(uuid.uuid4()),
                        "quantity": 1,
                        "unit_price": "9.99",
                    }
                ],
            },
        )
        assert r.status_code == 400
        body = r.json()
        assert body.get("code") == "insufficient_stock"
    finally:
        app.dependency_overrides.clear()
