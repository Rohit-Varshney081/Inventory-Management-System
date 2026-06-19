from __future__ import annotations

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.repositories.customer_repository import CustomerRepository
from app.repositories.dashboard_repository import DashboardRepository
from app.repositories.inventory_repository import InventoryRepository
from app.repositories.order_repository import OrderRepository
from app.repositories.product_repository import ProductRepository
from app.services.customer_service import CustomerService
from app.services.dashboard_service import DashboardService
from app.services.inventory_service import InventoryService
from app.services.order_service import OrderService
from app.services.product_service import ProductService


def get_db_session() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


DbSession = Annotated[Session, Depends(get_db_session)]


def get_dashboard_service(db: DbSession) -> DashboardService:
    return DashboardService(DashboardRepository(db))


def get_product_service(db: DbSession) -> ProductService:
    return ProductService(ProductRepository(db))


def get_customer_service(db: DbSession) -> CustomerService:
    return CustomerService(CustomerRepository(db))


def get_inventory_service(db: DbSession) -> InventoryService:
    return InventoryService(InventoryRepository(db), ProductRepository(db))


def get_order_service(db: DbSession) -> OrderService:
    return OrderService(
        OrderRepository(db),
        CustomerRepository(db),
        ProductRepository(db),
    )


PageParam = Annotated[int, Query(ge=1, description="1-based page index")]
PageSizeDefault = Annotated[int, Query(ge=1, le=100, description="Items per page")]
PageSizeLarge = Annotated[int, Query(ge=1, le=100, description="Items per page (large lists)")]

DashboardServiceDep = Annotated[DashboardService, Depends(get_dashboard_service)]
ProductServiceDep = Annotated[ProductService, Depends(get_product_service)]
CustomerServiceDep = Annotated[CustomerService, Depends(get_customer_service)]
InventoryServiceDep = Annotated[InventoryService, Depends(get_inventory_service)]
OrderServiceDep = Annotated[OrderService, Depends(get_order_service)]
