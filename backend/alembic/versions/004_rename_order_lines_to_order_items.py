"""rename order_lines to order_items

Revision ID: 004_order_items
Revises: 003_customer_email_unique
Create Date: 2026-06-19

"""

from typing import Sequence, Union

from alembic import op

revision: str = "004_order_items"
down_revision: Union[str, None] = "003_customer_email_unique"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.rename_table("order_lines", "order_items")
    op.execute("ALTER INDEX IF EXISTS ix_order_lines_order_id RENAME TO ix_order_items_order_id")


def downgrade() -> None:
    op.execute("ALTER INDEX IF EXISTS ix_order_items_order_id RENAME TO ix_order_lines_order_id")
    op.rename_table("order_items", "order_lines")
