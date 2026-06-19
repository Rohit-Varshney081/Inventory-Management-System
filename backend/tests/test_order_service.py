"""OrderService unit tests."""

from __future__ import annotations

import uuid
from decimal import Decimal
from unittest.mock import MagicMock

import pytest

from app.exceptions.domain import InsufficientStockError, NotFoundError
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderItemCreate
from app.services.order_service import OrderService


@pytest.fixture
def order_repo() -> MagicMock:
    return MagicMock()


@pytest.fixture
def customer_repo() -> MagicMock:
    return MagicMock()


@pytest.fixture
def product_repo() -> MagicMock:
    return MagicMock()


@pytest.fixture
def service(order_repo: MagicMock, customer_repo: MagicMock, product_repo: MagicMock) -> OrderService:
    return OrderService(order_repo, customer_repo, product_repo)


def test_create_customer_missing(service: OrderService, customer_repo: MagicMock) -> None:
    customer_repo.get_by_id.return_value = None
    cid = uuid.uuid4()
    with pytest.raises(NotFoundError, match="customer"):
        service.create(
            OrderCreate(
                customer_id=cid,
                items=[OrderItemCreate(product_id=uuid.uuid4(), quantity=1, unit_price=Decimal("1"))],
            )
        )


def test_create_insufficient_stock(service: OrderService, customer_repo: MagicMock, product_repo: MagicMock) -> None:
    customer_repo.get_by_id.return_value = MagicMock()
    pid = uuid.uuid4()
    p = Product(sku="s", name="n", uom="ea", quantity=1)
    p.id = pid
    product_repo.get_by_id_for_update.return_value = p
    with pytest.raises(InsufficientStockError) as exc:
        service.create(
            OrderCreate(
                customer_id=uuid.uuid4(),
                items=[OrderItemCreate(product_id=pid, quantity=5, unit_price=Decimal("2"))],
            )
        )
    assert exc.value.status_code == 400
    assert exc.value.details.get("required") == 5


def test_create_success_deducts_and_persists(
    service: OrderService, order_repo: MagicMock, customer_repo: MagicMock, product_repo: MagicMock
) -> None:
    customer_repo.get_by_id.return_value = MagicMock()
    pid = uuid.uuid4()
    p = Product(sku="s", name="n", uom="ea", quantity=10)
    p.id = pid
    product_repo.get_by_id_for_update.return_value = p
    product_repo.get_by_id.return_value = p

    saved = Order(customer_id=uuid.uuid4(), order_number="SO-X", status="completed", total_amount=Decimal("6"))
    order_repo.add.return_value = saved

    out = service.create(
        OrderCreate(
            customer_id=uuid.uuid4(),
            items=[OrderItemCreate(product_id=pid, quantity=2, unit_price=Decimal("3"))],
        )
    )

    assert out is saved
    assert p.quantity == 8
    order_repo.add.assert_called_once()


def test_delete_restores_stock(service: OrderService, order_repo: MagicMock, product_repo: MagicMock) -> None:
    pid = uuid.uuid4()
    p = Product(sku="s", name="n", uom="ea", quantity=5)
    p.id = pid
    item = OrderItem(product_id=pid, quantity=2, unit_price=Decimal("1"), line_total=Decimal("2"))
    order = Order(customer_id=uuid.uuid4(), order_number="SO-1", status="completed", total_amount=Decimal("2"))
    order.items = [item]

    order_repo.get_by_id.return_value = order
    product_repo.get_by_id_for_update.return_value = p
    product_repo.get_by_id.return_value = p

    service.delete(order.id)

    assert p.quantity == 7
    order_repo.delete.assert_called_once_with(order)
