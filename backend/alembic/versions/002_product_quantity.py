"""add products.quantity

Revision ID: 002_product_quantity
Revises: 001_initial
Create Date: 2026-06-19

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002_product_quantity"
down_revision: Union[str, None] = "001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "products",
        sa.Column("quantity", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_check_constraint(
        "ck_products_quantity_non_negative",
        "products",
        "quantity >= 0",
    )
    op.alter_column("products", "quantity", server_default=None)


def downgrade() -> None:
    op.drop_constraint("ck_products_quantity_non_negative", "products", type_="check")
    op.drop_column("products", "quantity")
