from __future__ import annotations

from fastapi import APIRouter, status

from app.api.deps import InventoryServiceDep, PageParam, PageSizeLarge
from app.schemas.common import Page, PageMeta
from app.schemas.inventory import LocationCreate, LocationRead, StockRead, StockUpsert

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("/locations", response_model=Page[LocationRead])
def list_locations(
    svc: InventoryServiceDep,
    page: PageParam = 1,
    page_size: PageSizeLarge = 50,
) -> Page[LocationRead]:
    items, total = svc.list_locations(page=page, page_size=page_size)
    return Page(
        items=[LocationRead.model_validate(x) for x in items],
        meta=PageMeta(total=total, page=page, page_size=page_size),
    )


@router.post("/locations", response_model=LocationRead, status_code=status.HTTP_201_CREATED)
def create_location(svc: InventoryServiceDep, payload: LocationCreate) -> LocationRead:
    return LocationRead.model_validate(svc.create_location(payload))


@router.get("/stock", response_model=Page[StockRead])
def list_stock(
    svc: InventoryServiceDep,
    page: PageParam = 1,
    page_size: PageSizeLarge = 50,
) -> Page[StockRead]:
    items, total = svc.list_stock(page=page, page_size=page_size)
    return Page(
        items=[StockRead.model_validate(x) for x in items],
        meta=PageMeta(total=total, page=page, page_size=page_size),
    )


@router.put("/stock", response_model=StockRead)
def upsert_stock(svc: InventoryServiceDep, payload: StockUpsert) -> StockRead:
    return StockRead.model_validate(svc.upsert_stock(payload))
