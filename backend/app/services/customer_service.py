from __future__ import annotations

import logging
import uuid

from sqlalchemy.exc import IntegrityError

from app.exceptions.domain import ConflictError, NotFoundError
from app.models.customer import Customer
from app.repositories.customer_repository import CustomerRepository
from app.schemas.customer import CustomerCreate

logger = logging.getLogger(__name__)


class CustomerService:
    def __init__(self, repo: CustomerRepository) -> None:
        self.repo = repo

    def create(self, data: CustomerCreate) -> Customer:
        email_str = str(data.email) if data.email is not None else None
        if email_str:
            if self.repo.get_by_email_normalized(email_str):
                raise ConflictError(f"Email already registered: {email_str}")
        customer = Customer(
            name=data.name.strip(),
            email=email_str,
            phone=data.phone,
        )
        try:
            return self.repo.add(customer)
        except IntegrityError as e:
            logger.warning("customer create integrity error: %s", e)
            raise ConflictError("Could not create customer (email may already exist)") from e

    def get(self, customer_id: uuid.UUID) -> Customer:
        customer = self.repo.get_by_id(customer_id)
        if customer is None:
            raise NotFoundError("customer", str(customer_id))
        return customer

    def list(self, *, page: int, page_size: int, search: str | None = None) -> tuple[list[Customer], int]:
        return self.repo.list_customers(page=page, page_size=page_size, search=search)

    def delete(self, customer_id: uuid.UUID) -> None:
        customer = self.repo.get_by_id(customer_id)
        if customer is None:
            raise NotFoundError("customer", str(customer_id))
        try:
            self.repo.delete(customer)
        except IntegrityError as e:
            logger.warning("customer delete blocked: %s", e)
            raise ConflictError("Customer has orders and cannot be deleted") from e
