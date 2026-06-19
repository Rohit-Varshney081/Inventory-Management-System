"""index for dashboard low-stock filter (is_active + quantity)

Revision ID: 005_dashboard_idx
Revises: 004_order_items
Create Date: 2026-06-19

"""

from typing import Sequence, Union

from alembic import op

revision: str = "005_dashboard_idx"
down_revision: Union[str, None] = "004_order_items"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index(
        "ix_products_active_quantity",
        "products",
        ["is_active", "quantity"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_products_active_quantity", table_name="products")
