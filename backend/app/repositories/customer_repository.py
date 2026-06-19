from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.repositories.base import BaseRepository


class CustomerRepository(BaseRepository):
    def __init__(self, db: Session) -> None:
        super().__init__(db)

    def get_by_id(self, customer_id: uuid.UUID) -> Customer | None:
        return self.db.get(Customer, customer_id)

    def get_by_email_normalized(self, email: str) -> Customer | None:
        key = email.strip().lower()
        stmt = select(Customer).where(func.lower(func.trim(Customer.email)) == key)
        return self.db.scalar(stmt)

    def list_customers(
        self,
        *,
        page: int = 1,
        page_size: int = 50,
        search: str | None = None,
    ) -> tuple[list[Customer], int]:
        stmt = select(Customer).order_by(Customer.name)
        if search and (term := search.strip()):
            pat = f"%{term}%"
            stmt = stmt.where(
                (Customer.name.ilike(pat)) | (Customer.email.ilike(pat)) | (Customer.phone.ilike(pat))
            )
        return self.paginate(stmt, page=page, page_size=page_size)

    def add(self, customer: Customer) -> Customer:
        self.db.add(customer)
        self.db.flush()
        return customer

    def delete(self, customer: Customer) -> None:
        self.db.delete(customer)
        self.db.flush()
