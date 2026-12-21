# Data Model: Storefront MVP

**Created**: 2026-12-20
**Feature**: specs/001-storefront-mvp

## Entity: User

| Field | Type | Description | Rules |
|-------|------|-------------|-------|
| id | UUID | Primary key | Auto-generated; unique |
| name | VARCHAR(100) | User's full name | Required; min 2 chars |
| email | VARCHAR(255) | User's email address | Required; unique; validated format |
| password_hash | VARCHAR(255) | Hashed password | Required; never stored in plain text; Argon2 or bcrypt per constitution Art III.2 |
| role | ENUM('buyer', 'seller') | User's role | Required; default 'buyer'; per constitution Art I.1 (three actors: Buyer, Seller, Admin — Admin out of scope) |
| email_verified | BOOLEAN | Whether email has been verified | Default false; per constitution Art III.4 (hashed passwords, rate-limited login) |
| created_at | TIMESTAMP | Account creation time | Auto-generated; not null |
| updated_at | TIMESTAMP | Last update time | Auto-generated; not null |

**Relationships**:
- **One-to-One**: User ↔ Profile (optional; profile can be added later)
- **One-to-Many**: User ↔ Product (owner; seller's products)
- **One-to-Many**: User ↔ Cart (cart items; one active cart per user/session)

---

## Entity: Product

| Field | Type | Description | Rules |
|-------|------|-------------|-------|
| id | UUID | Primary key | Auto-generated; unique |
| seller_id | UUID | Owning seller | Foreign key → User.id; role must be 'seller'; per constitution Art II.4 (multi-vendor separation: each order splits per seller into sub-orders) |
| title | VARCHAR(200) | Product title | Required; min 3 chars; validated FR-010 (field-level error messages) |
| description | TEXT | Product description | Optional; if present, must not be empty |
| category | VARCHAR(100) | Product category | Optional; used for browsing/filtering (FR-012: "Visitors MUST be able to browse products by category and search by keyword") |
| regular_price | DECIMAL(10,2) | Regular price in currency minor units | Required; must be > 0; stored as integer minor units (paisa/cents) per constitution Art II.3 (never use floating point for money) |
| sale_price | DECIMAL(10,2) | Sale price (discounted) | Optional; must be < regular_price if present; per constitution Art II.3 and FR-017 ("sale price MUST be lower than the regular price; invalid offers MUST be rejected") |
| stock_quantity | INTEGER | Current stock quantity | Required; ≥ 0; per constitution Art I.6 ("Overselling is a defect"); FR-011: "Products with zero stock MUST show 'Out of stock' and MUST NOT be addable to the cart" |
| status | ENUM('active', 'out_of_stock', 'removed') | Product visibility status | Default 'active'; automatically set to 'out_of_stock' when stock_quantity = 0; 'removed' when seller removes product |
| has_offer | BOOLEAN | Whether product has active offer | Default false; per constitution Art II.5 (pluggable payments — offers sit behind payment-provider interface, but offers are product-level) |
| offer_start_time | TIMESTAMP | Offer start time | Optional; required if has_offer = true; per FR-013 ("A product MUST support an optional offer with a sale price (or percentage off), a start time, and an end time") |
| offer_end_time | TIMESTAMP | Offer end time | Optional; required if has_offer = true; offer auto-expires at this time per FR-015 ("Offers MUST start and end automatically at their set times without manual action") |

**Relationships**:
- **Many-to-One**: Product → User (seller); indexed foreign key per constitution Art V.4 ("index every foreign key")
- **One-to-Many**: Product ↔ Offer (one offer per product; offers table may be separate or embedded)
- **One-to-Many**: Product ↔ Cart Item (items in carts)

**Constraints**:
- CHECK: sale_price < regular_price WHEN sale_price IS NOT NULL
- CHECK: stock_quantity ≥ 0
- CONSTRAINT: FK seller → User (seller role validated)

---

## Entity: Offer

| Field | Type | Description | Rules |
|-------|------|-------------|-------|
| id | UUID | Primary key | Auto-generated; unique |
| product_id | UUID | Associated product | Foreign key → Product.id; one offer per product |
| sale_price | DECIMAL(10,2) | Discounted sale price | Optional; if present, must be < product.regular_price |
| discount_percentage | DECIMAL(5,2) | Percentage off (e.g., 20 for 20%) | Optional; either sale_price OR discount_percentage, not both |
| start_time | TIMESTAMP | Offer start time | Required; offer auto-starts at this time |
| end_time | TIMESTAMP | Offer end time | Required; offer auto-ends at this time; per FR-015 ("Offers MUST start and end automatically at their set times without manual action") |

**Relationships**:
- **Many-to-One**: Offer → Product (one offer per product)

**Constraints**:
- CHECK: (sale_price IS NOT NULL) XOR (discount_percentage IS NOT NULL) — either/or, not both
- CHECK: discount_percentage ≥ 0 AND discount_percentage ≤ 100
- CONSTRAINT: FK product → Product (exists)

---

## Entity: Category

| Field | Type | Description | Rules |
|-------|------|-------------|-------|
| id | UUID | Primary key | Auto-generated; unique |
| name | VARCHAR(100) | Category name | Required; unique; used for browsing/filtering (FR-012) |
| slug | VARCHAR(100) | URL-friendly slug | Required; unique; generated from name |
| description | TEXT | Category description | Optional |

**Relationships**:
- **Many-to-Many**: Category ↔ Product (products can belong to multiple categories; junction table product_categories if needed)

---

## Entity: Cart

| Field | Type | Description | Rules |
|-------|------|-------------|-------|
| id | UUID | Primary key | Auto-generated; unique |
| user_id | UUID | Owner (NULL for guest carts) | Foreign key → User.id; NULL for guest carts (session-based); per FR-021 ("The cart MUST persist across sessions for signed-in users and be merged with the guest cart upon sign-in") |
| session_id | VARCHAR(255) | Session identifier | For guest carts (when user_id is NULL); unique per session |
| created_at | TIMESTAMP | Cart creation time | Auto-generated; not null |
| updated_at | TIMESTAMP | Last update time | Auto-generated; not null |

**Relationships**:
- **One-to-Many**: Cart ↔ Cart Item (items in cart)

**Constraints**:
- EITHER user_id IS NOT NULL OR session_id IS NOT NULL (not both NULL)
- UNIQUE constraint on session_id WHERE user_id IS NULL (only one guest cart per session)

---

## Entity: Cart Item

| Field | Type | Description | Rules |
|-------|------|-------------|-------|
| id | UUID | Primary key | Auto-generated; unique |
| cart_id | UUID | Parent cart | Foreign key → Cart.id; cascade delete |
| product_id | UUID | Product in cart | Foreign key → Product.id |
| quantity | INTEGER | Quantity of this product | Required; ≥ 1; ≤ product.stock_quantity per FR-022 ("Quantities MUST NOT exceed available stock"); default 1 |
| unit_price | DECIMAL(10,2) | Price at time of addition | Required; captured at add-to-cart time; per FR-023 ("Prices and totals MUST always be calculated by the system, never trusted from the browser") — this captures the price at add-time for display; recalculation on view uses current prices |
| price_changed_at | TIMESTAMP | When price was last updated | Optional; tracks if product price changed since addition |

**Relationships**:
- **Many-to-One**: Cart Item → Cart (belongs to cart)
- **Many-to-One**: Cart Item → Product (product in cart)

**Constraints**:
- CHECK: quantity ≥ 1
- CHECK: quantity ≤ product.stock_quantity (enforced at DB level or via application logic before save)
- CONSTRAINT: FK cart → Cart
- CONSTRAINT: FK product → Product

---

## Entity: Order (out of scope, defined for completeness)

> **Note**: Orders are out of scope for this MVP feature. This entity is defined for completeness and to preserve order history when products are removed (constitution Art II.9: "Removal means soft removal (hidden, restorable for 30 days), not permanent deletion"; constitution Art II.4: "Each order splits per seller into sub-orders").

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Buyer |
| seller_id | UUID | Seller (order splits per seller) |
| product_suborders | JSON | Split line items per seller |
| status | ENUM | Order state machine (per constitution Art II.2) |
| total_amount | DECIMAL | Total in minor units |
| created_at | TIMESTAMP | Order creation |
| updated_at | TIMESTAMP | Last status change |

**Relationships**:
- **Many-to-One**: Order → User (buyer)
- **Many-to-One**: Order → Seller (seller)

---

## Entity: Audit Log (constitution Art III.2)

> **Note**: Constitution Art III.2 requires audit logging of admin and seller actions that change money, stock, order state, or account status.

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Actor (admin or seller) |
| action | ENUM | Type of action (CREATE, UPDATE, DELETE, STATUS_CHANGE, STOCK_CHANGE, MONEY_CHANGE) |
| entity_type | ENUM | Type of entity affected (PRODUCT, USER, CART, ORDER) |
| entity_id | UUID | ID of affected entity |
| changes | JSON | before/after state changes |
| timestamp | TIMESTAMP | When action occurred |
| ip_address | VARCHAR | Source IP (for security monitoring) |

**Relationships**:
- **Many-to-One**: Audit Log → User (actor)

**Constraints**:
- INSERT requires audit trigger or application-layer logging
- Changes JSON must include at minimum: entity_id, field_changed, before_value, after_value