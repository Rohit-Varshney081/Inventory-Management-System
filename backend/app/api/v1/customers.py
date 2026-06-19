from __future__ import annotations

import uuid

from fastapi import APIRouter, Query, Response, status

from app.api.deps import CustomerServiceDep, PageParam, PageSizeLarge
from app.schemas.common import Page, PageMeta
from app.schemas.customer import CustomerCreate, CustomerRead

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("", response_model=Page[CustomerRead])
def list_customers(
    svc: CustomerServiceDep,
    page: PageParam = 1,
    page_size: PageSizeLarge = 50,
    search: str | None = Query(
        default=None,
        max_length=120,
        description="Filter by name, email, or phone (case-insensitive)",
    ),
) -> Page[CustomerRead]:
    items, total = svc.list(page=page, page_size=page_size, search=search)
    return Page(
        items=[CustomerRead.model_validate(c) for c in items],
        meta=PageMeta(total=total, page=page, page_size=page_size),
    )


@router.post("", response_model=CustomerRead, status_code=status.HTTP_201_CREATED)
def create_customer(svc: CustomerServiceDep, payload: CustomerCreate) -> CustomerRead:
    return CustomerRead.model_validate(svc.create(payload))


@router.get("/{customer_id}", response_model=CustomerRead)
def get_customer(svc: CustomerServiceDep, customer_id: uuid.UUID) -> CustomerRead:
    return CustomerRead.model_validate(svc.get(customer_id))


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_customer(svc: CustomerServiceDep, customer_id: uuid.UUID) -> Response:
    svc.delete(customer_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
