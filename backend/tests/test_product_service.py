"""Unit tests for ProductService (repository mocked)."""

from __future__ import annotations

import uuid
from unittest.mock import MagicMock

import pytest

from app.exceptions.domain import ConflictError, NotFoundError
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductReplace
from app.services.product_service import ProductService


@pytest.fixture
def repo() -> MagicMock:
    return MagicMock()


@pytest.fixture
def service(repo: MagicMock) -> ProductService:
    return ProductService(repo)


def test_create_raises_when_sku_exists(service: ProductService, repo: MagicMock) -> None:
    repo.get_by_sku.return_value = MagicMock()
    with pytest.raises(ConflictError, match="SKU already exists"):
        service.create(ProductCreate(sku="DUP", name="A"))


def test_create_persists_product(service: ProductService, repo: MagicMock) -> None:
    repo.get_by_sku.return_value = None
    saved = Product(sku="S1", name="N1", uom="ea", quantity=3)
    repo.add.return_value = saved

    out = service.create(ProductCreate(sku="S1", name="N1", quantity=3))

    assert out is saved
    repo.add.assert_called_once()
    added = repo.add.call_args[0][0]
    assert added.sku == "S1"
    assert added.quantity == 3


def test_replace_not_found(service: ProductService, repo: MagicMock) -> None:
    pid = uuid.uuid4()
    repo.get_by_id.return_value = None
    with pytest.raises(NotFoundError):
        service.replace(pid, ProductReplace(sku="S", name="N", uom="ea", quantity=1, is_active=True))


def test_replace_sku_conflict_with_other_row(service: ProductService, repo: MagicMock) -> None:
    pid = uuid.uuid4()
    other_id = uuid.uuid4()
    product = Product(sku="OLD", name="Old", uom="ea", quantity=0)
    product.id = pid
    other = MagicMock(id=other_id)
    repo.get_by_id.return_value = product
    repo.get_by_sku.return_value = other

    with pytest.raises(ConflictError, match="SKU already exists"):
        service.replace(pid, ProductReplace(sku="NEW", name="N", uom="ea", quantity=0, is_active=True))


def test_replace_same_sku_allowed(service: ProductService, repo: MagicMock) -> None:
    pid = uuid.uuid4()
    product = Product(sku="SAME", name="Old", uom="ea", quantity=1)
    product.id = pid
    repo.get_by_id.return_value = product
    repo.get_by_sku.return_value = product

    out = service.replace(
        pid,
        ProductReplace(sku="SAME", name="New", uom="bx", quantity=5, is_active=False),
    )

    assert out.name == "New"
    assert out.uom == "bx"
    assert out.quantity == 5
    assert out.is_active is False
    repo.flush.assert_called_once()


def test_delete_not_found(service: ProductService, repo: MagicMock) -> None:
    repo.get_by_id.return_value = None
    with pytest.raises(NotFoundError):
        service.delete(uuid.uuid4())
