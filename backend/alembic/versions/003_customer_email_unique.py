"""unique lower(email) for customers when email set

Revision ID: 003_customer_email_unique
Revises: 002_product_quantity
Create Date: 2026-06-19

"""

from typing import Sequence, Union

from alembic import op

revision: str = "003_customer_email_unique"
down_revision: Union[str, None] = "002_product_quantity"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        CREATE UNIQUE INDEX ix_customers_email_lower_unique
        ON customers (lower(trim(email)))
        WHERE email IS NOT NULL AND trim(email) <> '';
        """
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_customers_email_lower_unique;")
