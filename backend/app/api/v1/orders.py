from __future__ import annotations

import uuid

from fastapi import APIRouter, Response, status

from app.api.deps import OrderServiceDep, PageParam, PageSizeDefault
from app.schemas.common import Page, PageMeta
from app.schemas.order import OrderCreate, OrderRead

router = APIRouter(prefix="/orders", tags=["orders"])


def _order_read(order) -> OrderRead:
    return OrderRead.model_validate(order)


@router.get("", response_model=Page[OrderRead])
def list_orders(
    svc: OrderServiceDep,
    page: PageParam = 1,
    page_size: PageSizeDefault = 20,
) -> Page[OrderRead]:
    items, total = svc.list(page=page, page_size=page_size)
    return Page(
        items=[_order_read(o) for o in items],
        meta=PageMeta(total=total, page=page, page_size=page_size),
    )


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
def create_order(svc: OrderServiceDep, payload: OrderCreate) -> OrderRead:
    order = svc.create(payload)
    order = svc.get(order.id)
    return _order_read(order)


@router.get("/{order_id}", response_model=OrderRead)
def get_order(svc: OrderServiceDep, order_id: uuid.UUID) -> OrderRead:
    return _order_read(svc.get(order_id))


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_order(svc: OrderServiceDep, order_id: uuid.UUID) -> Response:
    svc.delete(order_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
