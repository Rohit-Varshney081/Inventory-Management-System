"""CustomerService unit tests (mocked repository)."""

from __future__ import annotations

import uuid
from unittest.mock import MagicMock

import pytest

from app.exceptions.domain import ConflictError, NotFoundError
from app.models.customer import Customer
from app.schemas.customer import CustomerCreate
from app.services.customer_service import CustomerService


@pytest.fixture
def repo() -> MagicMock:
    return MagicMock()


@pytest.fixture
def service(repo: MagicMock) -> CustomerService:
    return CustomerService(repo)


def test_create_conflict_when_email_exists(service: CustomerService, repo: MagicMock) -> None:
    repo.get_by_email_normalized.return_value = MagicMock()
    with pytest.raises(ConflictError, match="Email already registered"):
        service.create(CustomerCreate(name="N", email="a@example.com"))


def test_create_without_email_skips_lookup(service: CustomerService, repo: MagicMock) -> None:
    repo.get_by_email_normalized.return_value = None
    saved = Customer(name="N", email=None, phone=None)
    repo.add.return_value = saved
    out = service.create(CustomerCreate(name="N"))
    assert out is saved
    repo.get_by_email_normalized.assert_not_called()


def test_delete_not_found(service: CustomerService, repo: MagicMock) -> None:
    repo.get_by_id.return_value = None
    with pytest.raises(NotFoundError):
        service.delete(uuid.uuid4())
