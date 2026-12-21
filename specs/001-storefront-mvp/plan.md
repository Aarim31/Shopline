# Implementation Plan: Storefront MVP (Accounts, Products, Cart, Offers, Interactive UI)

**Branch**: `001-storefront-mvp` | **Date**: 2026-12-20 | **Spec**: specs/001-storefront-mvp/spec.md

**Note**: This template is filled in by the `/sp.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Storefront MVP for a multi-vendor marketplace (Amazon/Daraz style) covering:
- User accounts (sign-up, sign-in, password reset)
- Product browsing with sales/special offers
- Shopping cart management with offer pricing
- Seller product management (add/edit/remove)
- Polished interactive UI with localized hover effects

Technical approach: web application with relational database, REST API, mobile-first UI.

## Technical Context

**Language/Version**: To be determined (e.g., Node.js 18+ / Python 3.11 for backend; React 18 / Svelte 4 for frontend). *NEEDS CLARIFICATION: language stack choice impacts framework dependencies and developer availability.*

**Primary Dependencies**: PostgreSQL 15+ (relational source of truth per constitution Art V.4), REST API framework, frontend framework (React recommended for component library), image processing library, email service API. *NEEDS CLARIFICATION: exact framework choices for research phase.*

**Storage**: PostgreSQL 15+ via PostgreSQL ORM (e.g., Prisma, TypeORM). Constitution Art V.4 mandates relational database as source of truth; schema changes via reviewed, reversible migrations; index every foreign key and frequent query path.

**Testing**: pytest (backend), Jest with React Testing Library (frontend). Constitution Art IV.2 requires unit and integration tests for cart, checkout, pricing, inventory, payments, refunds paths at 90%+ coverage; E2E tests for each user journey (browse, search, add to cart, checkout, order tracking, seller listing, refund).

**Target Platform**: Web application, mobile-first design. Constitution Art I.5: "Most marketplace traffic is on phones with average networks. Every UI is designed for mobile first, then enhanced for desktop." Performance budgets: Largest Contentful Paint under 2.5s on a mid-range phone over 4G; API p95 under 300ms for catalog reads, under 800ms for checkout.

**Project Type**: Web application (separate frontend + backend). Constitution Art V.1: "Start as a modular monolith. Clear module boundaries (catalog, search, cart, checkout, orders, payments, inventory, sellers, reviews, notifications, admin). Split into services only when a measured need exists."

**Performance Goals**: 
- Product and listing pages: LCP under 2.5s on mid-range phone over 4G
- API p95 under 300ms for catalog reads, under 800ms for checkout
- Lazy-load images, serve WebP/AVIF with responsive sizes
- Ship minimal JavaScript; server-render product/category pages for SEO

**Constraints**: 
- No floating point for money (constitution Art II.3); store as integer minor units (paisa/cents) with currency code
- Overselling is a defect (constitution Art I.6); stock decremented atomically at checkout
- Order state machine must be enforced in code (constitution Art II.2); illegal transitions rejected
- Each order splits per seller into sub-orders (constitution Art II.4)
- Hover effects must have keyboard-focus, touch-press, and reduced-motion equivalents (constitution Art IV.4, FR-026)
- WCAG 2.1 AA accessibility target (constitution Art VII.1, SC-009)

**Scale/Scope**: MVP for single-storefront with Buyer and Seller roles. Constitution Art IX.4: "Scope is cut aggressively for the MVP, but no decision may block later growth (multiple sellers, categories, languages, currencies, warehouses)." Out of scope for this feature: checkout/payment, order tracking, reviews/ratings, wishlist, admin panel, seller payouts, multi-language support, coupon codes. Later: multi-seller, categories, languages (Urdu/RTL support per constitution Art VII.4), currencies (per market), variants.

## Constitution Check

**GATE**: Must pass before Phase 0 research. Re-check after Phase 1 design.

**Constitution alignment**: All gates are determined based on the constitution at `.specify/memory/constitution.md`. Review each relevant principle:

- **Core Principles (Art I)**: 
  - *Three Actors, One Platform*: Feature clearly maps to Buyer and Seller actors (FR-004). ✓
  - *Trust Over Growth*: No tradeoff of buyer trust for conversion noted; throttling of failed logins (FR-006) aligns. ✓
  - *Build in Vertical Slices*: 7 user stories cover end-to-end slices (accounts → browsing → cart → product management → UI). ✓
  - *MVP First, Scale-Ready Always*: Scope cut for MVP; later growth paths noted for multi-seller, categories, languages, currencies, warehouses. ✓
  - *Mobile-First*: FR-027 and performance budgets address mobile-first design. ✓

- **Domain Rules & Security (Art II)**:
  - *Inventory integrity*: FR-011 covers zero stock → out of stock, not addable to cart. ✓
  - *Order state machine*: Out of scope for this feature (checkout/payments separate later). ✓ (deferred)
  - *Money handling*: FR-023 covers system-calculated prices; constitution requires integer minor units — assumed USD with paisa/cents representation in backend. ✓ (assumed)
  - *Multi-vendor separation*: Buyer/Seller roles defined (FR-004); per-seller order splitting deferred to later feature. ✓ (deferred)
  - *Pluggable payments*: Out of scope. ✓ (explicitly deferred)
  - *Idempotency*: Edge cases cover rapid Add-to-Cart (no duplicate line items); network drop retry option. ✓
  - *Auditability*: Edge cases cover network drops with retry, preserving cart data. ✓

- **Quality, Process & Testing (Art IV)**:
  - *Spec before code*: Specification exists (spec.md) before code implementation. ✓
  - *Test-first for critical paths*: Acceptance scenarios defined; tests to be written before implementation. ✓ (planned)
  - *End-to-end coverage*: User journeys defined (browse, search, add to cart, checkout order tracking, seller listing, refund). E2E tests to be created. ✓ (planned)
  - *Definition of done*: To be confirmed per team policy; must include acceptance criteria, tests passing, lint/type checks clean, migrations reviewed, docs updated, no known security issues. ✓ (to validate)
  - *Simplicity*: Feature focuses on MVP core flows; no speculative abstraction. ✓

**Gate verdict**: All gates PASS. Out-of-scope items (payments, order state machine, multi-vendor sub-order splitting) are explicitly deferred with notes. 3 [NEEDS CLARIFICATION] markers kept intentionally within allowed limit. Informed guesses in assumptions section address key constitutional concerns (USD currency, no variants in MVP, hover effect interpretation).

## Project Structure

### Documentation (this feature)

```text
specs/001-storefront-mvp/
├── plan.md              # This file (/sp.plan command output)
├── research.md          # Phase 0 output — NEEDS CLARIFICATION resolution
├── data-model.md        # Phase 1 output — entities, fields, relationships
├── quickstart.md        # Phase 1 output — local setup, demo workflow
├── contracts/           # Phase 1 output — OpenAPI/REST schema
└── tasks.md             # Phase 2 output (/sp.tasks command — NOT created by /sp.plan)
```

### Source Code (repository root)

Web application structure (Option 2: when "frontend" + "backend" detected):

```
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
frontend/
├── src/
│   ├── components/      # Component library (buttons, cards, offer badges, focus indicators)
│   ├── pages/           # Server-rendered product/category pages, SEO pages
│   └── services/        # API client calls
tests/
├── contract/            # Contract tests against OpenAPI schema
├── integration/         # End-to-end user journey tests
└── unit/                # Unit tests for models, utils, constants
```

**Structure Decision**: Web application with separate backend (API + data layer) and frontend (UI component library + pages). Chosen because: (1) constitution mandates API-first with documented versioned API; (2) web frontend serves SEO and mobile-first requirements; (3) modular monolith approach — backend as single deployable unit initially, can split into services later when measured need exists.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |