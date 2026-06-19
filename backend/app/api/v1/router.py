from fastapi import APIRouter

from app.api.v1 import customers, dashboard, health, inventory, orders, products

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(dashboard.router)
api_router.include_router(products.router)
api_router.include_router(customers.router)
api_router.include_router(inventory.router)
api_router.include_router(orders.router)
