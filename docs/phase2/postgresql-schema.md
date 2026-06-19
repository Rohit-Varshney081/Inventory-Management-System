# Phase 2 — PostgreSQL schema (Inventory & Orders)

This document describes the **target relational model** for products with embedded stock, customers, orders, and order line items. It is separate from the Phase 1 normalized inventory-location schema; use this as the reference when you migrate or greenfield Phase 2.

## ER diagram

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : "line item ref"

    PRODUCTS {
        uuid id PK
        text name
        text sku UK
        numeric price
        int quantity_in_stock
        timestamptz created_at
        timestamptz updated_at
    }

    CUSTOMERS {
        uuid id PK
        text full_name
        citext email UK
        text phone_number
        timestamptz created_at
    }

    ORDERS {
        uuid id PK
        uuid customer_id FK
        numeric total_amount
        text status
        timestamptz created_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        int quantity
        numeric unit_price
    }
```

## Foreign keys and cascading

| Child | Parent | ON DELETE | Rationale |
|-------|--------|-----------|-----------|
| `orders.customer_id` | `customers.id` | **RESTRICT** | Prevent deleting a customer who still has orders; archive customers instead. |
| `order_items.order_id` | `orders.id` | **CASCADE** | Removing an order removes its lines (or use soft-delete on orders and never hard-delete). |
| `order_items.product_id` | `products.id` | **RESTRICT** | Preserve invoice integrity; do not delete products referenced on orders. |

## Indexes (query-oriented)

| Table | Index | Purpose |
|-------|-------|---------|
| `products` | **UNIQUE** `(sku)` | Lookup and upsert by SKU. |
| `products` | `(lower(sku))` optional | Case-insensitive SKU if business rules require (not in base DDL). |
| `customers` | **UNIQUE** `(email)` | Login / dedupe; use `citext` for case-insensitive uniqueness. |
| `customers` | `(created_at DESC)` | Recent signups / admin lists. |
| `orders` | `(customer_id, created_at DESC)` | “Orders for customer” timeline. |
| `orders` | `(status, created_at DESC)` | Fulfillment queues by status. |
| `order_items` | `(order_id)` | Join lines to parent order (FK index). |
| `order_items` | `(product_id)` | Product sales history / analytics. |

## Inventory tracking

- **Source of truth:** `products.quantity_in_stock` for Phase 2 simplicity.
- **Consistency rule:** Any change that sells stock must run in a **single transaction**:
  1. `SELECT … FROM products WHERE id = $1 FOR UPDATE` (or `FOR NO KEY UPDATE` on PG11+).
  2. Verify `quantity_in_stock >= qty_sold`.
  3. Insert/update `order_items` and recompute `orders.total_amount` (or maintain via trigger — see SQL file comments).
  4. Decrement `products.quantity_in_stock`.

For high concurrency, consider a dedicated `inventory_movements` ledger later; this design optimizes for **read-heavy catalog** and **moderate write contention** on hot SKUs.

## Optimized query patterns

- **Order + lines (detail page):** `SELECT o.* FROM orders o WHERE o.id = $1` plus `SELECT * FROM order_items WHERE order_id = $1 ORDER BY id` (or single query with `JOIN` and JSON aggregation if preferred).
- **Open orders by status:** `WHERE status = $1 ORDER BY created_at DESC LIMIT $2` using `(status, created_at DESC)` index.
- **Stock guard:** always lock product row (`FOR UPDATE`) before confirming a sale to avoid oversell under concurrency.

## Files in this folder

- `create_tables.sql` — PostgreSQL DDL.
- `sqlalchemy_models.py` — SQLAlchemy 2.0 ORM definitions (reference; not wired into `app.main` until you migrate).
