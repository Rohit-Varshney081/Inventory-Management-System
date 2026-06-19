from __future__ import annotations

import logging
import uuid
from collections import defaultdict
from decimal import Decimal

from sqlalchemy.exc import IntegrityError

from app.exceptions.domain import ConflictError, InsufficientStockError, NotFoundError
from app.models.order import Order, OrderItem
from app.repositories.customer_repository import CustomerRepository
from app.repositories.order_repository import OrderRepository
from app.repositories.product_repository import ProductRepository
from app.schemas.order import OrderCreate, OrderItemCreate

logger = logging.getLogger(__name__)


def _line_total(qty: int, unit_price: Decimal) -> Decimal:
    return (Decimal(qty) * unit_price).quantize(Decimal("0.0001"))


class OrderService:
    def __init__(
        self,
        order_repo: OrderRepository,
        customer_repo: CustomerRepository,
        product_repo: ProductRepository,
    ) -> None:
        self.order_repo = order_repo
        self.customer_repo = customer_repo
        self.product_repo = product_repo

    def _aggregate_required_qty(self, items: list[OrderItemCreate]) -> dict[uuid.UUID, int]:
        need: defaultdict[uuid.UUID, int] = defaultdict(int)
        for it in items:
            need[it.product_id] += it.quantity
        return dict(need)

    def _lock_and_validate_stock(self, items: list[OrderItemCreate]) -> None:
        required = self._aggregate_required_qty(items)
        for pid in sorted(required):
            product = self.product_repo.get_by_id_for_update(pid)
            if product is None:
                raise NotFoundError("product", str(pid))
            if product.quantity < required[pid]:
                raise InsufficientStockError(
                    f"Insufficient stock for product {pid}",
                    details={
                        "product_id": str(pid),
                        "required": required[pid],
                        "available": product.quantity,
                    },
                )

    def _deduct_stock(self, items: list[OrderItemCreate]) -> None:
        for it in items:
            product = self.product_repo.get_by_id(it.product_id)
            if product is None:
                raise NotFoundError("product", str(it.product_id))
            product.quantity -= it.quantity

    def create(self, data: OrderCreate) -> Order:
        if self.customer_repo.get_by_id(data.customer_id) is None:
            raise NotFoundError("customer", str(data.customer_id))

        self._lock_and_validate_stock(data.items)

        built: list[OrderItem] = []
        total = Decimal("0")
        for it in data.items:
            lt = _line_total(it.quantity, it.unit_price)
            total += lt
            built.append(
                OrderItem(
                    product_id=it.product_id,
                    quantity=it.quantity,
                    unit_price=it.unit_price,
                    line_total=lt,
                )
            )

        self._deduct_stock(data.items)

        order_number = f"SO-{uuid.uuid4().hex[:12].upper()}"
        order = Order(
            customer_id=data.customer_id,
            order_number=order_number,
            status="completed",
            total_amount=total,
            items=built,
        )
        try:
            return self.order_repo.add(order)
        except IntegrityError as e:
            logger.warning("order create integrity error: %s", e)
            raise ConflictError("Could not create order") from e

    def get(self, order_id: uuid.UUID) -> Order:
        order = self.order_repo.get_by_id(order_id, with_items=True)
        if order is None:
            raise NotFoundError("order", str(order_id))
        return order

    def list(self, *, page: int, page_size: int) -> tuple[list[Order], int]:
        return self.order_repo.list_orders(page=page, page_size=page_size)

    def delete(self, order_id: uuid.UUID) -> None:
        order = self.order_repo.get_by_id(order_id, with_items=True)
        if order is None:
            raise NotFoundError("order", str(order_id))
        items = list(order.items)
        for pid in sorted({it.product_id for it in items}):
            self.product_repo.get_by_id_for_update(pid)
        for it in items:
            product = self.product_repo.get_by_id(it.product_id)
            if product is not None:
                product.quantity += it.quantity
        try:
            self.order_repo.delete(order)
        except IntegrityError as e:
            logger.warning("order delete failed: %s", e)
            raise ConflictError("Could not delete order") from e
