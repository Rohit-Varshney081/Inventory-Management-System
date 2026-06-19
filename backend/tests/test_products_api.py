"""API tests: validation without DB; dependency overrides where needed."""

from __future__ import annotations

import uuid
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.api import deps
from app.main import app
from app.services.product_service import ProductService


def test_post_products_empty_body_returns_422() -> None:
    client = TestClient(app)
    r = client.post("/api/v1/products", json={})
    assert r.status_code == 422
    body = r.json()
    assert body.get("code") == "validation_error"


def test_get_product_not_found_with_overridden_service() -> None:
    mock_repo = MagicMock()
    mock_repo.get_by_id.return_value = None
    svc = ProductService(mock_repo)
    app.dependency_overrides[deps.get_product_service] = lambda: svc
    try:
        client = TestClient(app)
        r = client.get(f"/api/v1/products/{uuid.uuid4()}")
        assert r.status_code == 404
        assert r.json().get("code") == "not_found"
    finally:
        app.dependency_overrides.clear()
