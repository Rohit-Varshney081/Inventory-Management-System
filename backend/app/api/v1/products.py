from __future__ import annotations

import uuid

from fastapi import APIRouter, Query, Response, status

from app.api.deps import PageParam, PageSizeDefault, ProductServiceDep
from app.schemas.common import Page, PageMeta
from app.schemas.product import ProductCreate, ProductRead, ProductReplace

router = APIRouter(prefix="/products", tags=["products"])


@router.get("", response_model=Page[ProductRead])
def list_products(
    svc: ProductServiceDep,
    page: PageParam = 1,
    page_size: PageSizeDefault = 20,
    active_only: bool = Query(default=False),
    search: str | None = Query(default=None, max_length=120, description="Filter by SKU or name (case-insensitive)"),
) -> Page[ProductRead]:
    items, total = svc.list(page=page, page_size=page_size, active_only=active_only, search=search)
    return Page(
        items=[ProductRead.model_validate(p) for p in items],
        meta=PageMeta(total=total, page=page, page_size=page_size),
    )


@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_product(svc: ProductServiceDep, payload: ProductCreate) -> ProductRead:
    product = svc.create(payload)
    return ProductRead.model_validate(product)


@router.get("/{product_id}", response_model=ProductRead)
def get_product(svc: ProductServiceDep, product_id: uuid.UUID) -> ProductRead:
    return ProductRead.model_validate(svc.get(product_id))


@router.put("/{product_id}", response_model=ProductRead)
def replace_product(svc: ProductServiceDep, product_id: uuid.UUID, payload: ProductReplace) -> ProductRead:
    return ProductRead.model_validate(svc.replace(product_id, payload))


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def delete_product(svc: ProductServiceDep, product_id: uuid.UUID) -> Response:
    svc.delete(product_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
