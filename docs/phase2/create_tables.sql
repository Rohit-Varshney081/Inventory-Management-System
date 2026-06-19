-- Phase 2 — PostgreSQL DDL (Inventory & Order Management)
-- Requires: gen_random_uuid() (PostgreSQL 13+)
--
-- Case-insensitive unique email (recommended):
CREATE EXTENSION IF NOT EXISTS citext;
--
-- If you cannot install extensions, replace `email citext` below with:
--   email text NOT NULL,
-- and add: CONSTRAINT customers_email_lower_unique UNIQUE (lower(email));

-- ---------------------------------------------------------------------------
-- PRODUCTS (catalog + denormalized stock)
-- ---------------------------------------------------------------------------
CREATE TABLE products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    sku text NOT NULL,
    price numeric(14, 4) NOT NULL CHECK (price >= 0),
    quantity_in_stock integer NOT NULL DEFAULT 0 CHECK (quantity_in_stock >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT products_sku_unique UNIQUE (sku)
);

CREATE INDEX idx_products_created_at ON products (created_at DESC);

COMMENT ON TABLE products IS 'Catalog row; quantity_in_stock is authoritative on-hand for Phase 2.';

-- ---------------------------------------------------------------------------
-- CUSTOMERS
-- ---------------------------------------------------------------------------
CREATE TABLE customers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name text NOT NULL,
    email citext NOT NULL,
    phone_number text,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT customers_email_unique UNIQUE (email)
);

CREATE INDEX idx_customers_created_at ON customers (created_at DESC);

-- ---------------------------------------------------------------------------
-- ORDERS
-- ---------------------------------------------------------------------------
CREATE TABLE orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id uuid NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
    total_amount numeric(14, 4) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    status text NOT NULL DEFAULT 'draft',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT orders_status_check CHECK (
        status IN ('draft', 'pending_payment', 'paid', 'fulfilled', 'cancelled')
    )
);

CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);
CREATE INDEX idx_orders_status_created ON orders (status, created_at DESC);

COMMENT ON COLUMN orders.total_amount IS 'Denormalized sum of line totals; maintain in application transaction or via trigger.';

-- ---------------------------------------------------------------------------
-- ORDER ITEMS (line items)
-- ---------------------------------------------------------------------------
CREATE TABLE order_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id uuid NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price numeric(14, 4) NOT NULL CHECK (unit_price >= 0)
);

CREATE INDEX idx_order_items_order_id ON order_items (order_id);
CREATE INDEX idx_order_items_product_id ON order_items (product_id);

COMMENT ON TABLE order_items IS 'Snapshot pricing per line; unit_price copied from product at sale time.';

-- ---------------------------------------------------------------------------
-- OPTIONAL: keep updated_at in sync on products (application can also set)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE PROCEDURE set_updated_at();
