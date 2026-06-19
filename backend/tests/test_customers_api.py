"""Customer API tests (validation + dependency overrides)."""

from __future__ import annotations

import uuid
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.api import deps
from app.main import app
from app.services.customer_service import CustomerService


def test_post_customers_invalid_email_returns_422() -> None:
    client = TestClient(app)
    r = client.post("/api/v1/customers", json={"name": "X", "email": "bad"})
    assert r.status_code == 422


def test_get_customers_passes_search_to_service() -> None:
    mock_svc = MagicMock()
    mock_svc.list.return_value = ([], 0)
    app.dependency_overrides[deps.get_customer_service] = lambda: mock_svc
    try:
        client = TestClient(app)
        r = client.get("/api/v1/customers", params={"search": "acme", "page": 1, "page_size": 10})
        assert r.status_code == 200
        mock_svc.list.assert_called_once()
        assert mock_svc.list.call_args.kwargs["search"] == "acme"
    finally:
        app.dependency_overrides.clear()


def test_get_customer_not_found_with_overridden_service() -> None:
    mock_repo = MagicMock()
    mock_repo.get_by_id.return_value = None
    svc = CustomerService(mock_repo)
    app.dependency_overrides[deps.get_customer_service] = lambda: svc
    try:
        client = TestClient(app)
        r = client.get(f"/api/v1/customers/{uuid.uuid4()}")
        assert r.status_code == 404
        assert r.json().get("code") == "not_found"
    finally:
        app.dependency_overrides.clear()
