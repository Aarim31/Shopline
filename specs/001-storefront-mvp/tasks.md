---
description: "Task list template for feature implementation"
---
# Tasks: Storefront MVP (Accounts, Products, Cart, Offers, Interactive UI)

**Input**: Design documents from `/specs/001-storefront-mvp/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: The examples below include test tasks. Tests are OPTIONAL - only include them if explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure per implementation plan
  - *File paths: package.json, .gitignore, .eslintrc, .prettierignore*
  - *Status: package.json and .gitignore exist; not yet verified by a test*
- [ ] T002 Initialize [language] project with [framework] dependencies
  - *File paths: package.json, npm install express, pg, bcrypt, helmet, cors*
  - *Status: Not yet verified by a passing test*
- [ ] T003 Configure linting and formatting tools (ESLint, Prettier)
  - *File paths: .eslintrc, .prettierrc, .eslintignore, .prettierignore*
  - *Status: Not implemented - only ignore files exist; no lint config or test yet*
- [ ] T004 Set up database schema migration framework (PostgreSQL + ORM)
  - *File paths: db/migrations/, Sequelize instance*
  - *Status: Not implemented - no migrations directory or migration test yet*
- [ ] T005 Configure environment configuration management
  - *File paths: .env, .env.example*
  - *Status: .env.example created; .env ignored by .gitignore; not yet verified by a test*

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [x] T006 [P] Implement authentication/authorization framework (JWT, role-based access)
  - *File paths: backend/src/middleware/auth.js, backend/src/routes/auth.js, backend/src/services/user_service.js*
  - *Maps to: FR-004, FR-005*
  - *Status: Verified: tests/contract/auth-signup.test.js, tests/contract/auth-login.test.js, tests/integration/user-journey.test.js, tests/contract/product-create.test.js passing*
- [x] T007 [P] Set up API routing and middleware structure
  - *File paths: backend/src/app.js, backend/src/routes/auth.js, backend/src/routes/products.js, backend/src/routes/cart.js, backend/src/middleware/*
  - *Maps to: All API endpoints*
  - *Status: Verified: contract/integration suites run against createApp() routing and middleware*
- [x] T008 [P] Create base models/entities that all stories depend on
  - *File paths: backend/src/models/user.js, backend/src/models/product.js, backend/src/models/cart.js*
  - *Maps to: User, Product and Cart entities*
  - *Status: Verified: tests/unit/user-model.test.js, tests/unit/product-model.test.js, tests/unit/cart-model.test.js passing*
- [ ] T009 [P] Set up error handling and logging infrastructure
  - *File paths: backend/src/errors.js, backend/src/logger.js*
  - *Maps to: All error handling*
  - *Status: Not yet verified by a passing test*
- [x] T010 [P] Configure test framework (Jest + Supertest)
  - *File paths: package.json (scripts.test, jest config), tests/**
  - *Maps to: All future test tasks*
  - *Status: Verified: Jest + Supertest configured in package.json*

## Phase 3: User Story 1 - Create an account and sign in (Priority: P1) 🎯 MVP

**Goal**: A visitor can create an account and sign in so that their cart, products, and orders are tied to them.

**Independent Test**: Register a new account, log out, log back in, and confirm the same account is shown.

### Tests for User Story 1 (OPTIONAL - only if tests requested)

- [x] T011 [P] [US1] Contract test for POST /api/auth/signup in tests/contract/auth-signup.test.js
- [x] T012 [P] [US1] Contract test for POST /api/auth/login in tests/contract/auth-login.test.js
- [x] T013 [P] [US1] Integration test for user registration journey in tests/integration/user-journey.test.js

### Implementation for User Story 1

- [x] T014 [P] [US1] Create User model with name, email, password_hash, role fields in backend/src/models/user.js
  - *Status: Verified: tests/unit/user-model.test.js passing*
- [x] T015 [P] [US1] Implement UserService with register(), login(), logout(), passwordResetRequest() methods in backend/src/services/user_service.js
  - *Status: Verified: backend/src/services/user_service.js covered by API tests*
- [x] T016 [US1] Implement POST /auth/signup endpoint in backend/src/routes/auth.js
  - *Status: Verified: tests/contract/auth-signup.test.js passing*
- [x] T017 [US1] Implement POST /auth/login endpoint in backend/src/routes/auth.js
  - *Status: Verified: tests/contract/auth-login.test.js passing*
- [x] T018 [US1] Implement POST /auth/logout endpoint in backend/src/routes/auth.js
  - *Status: Verified: tests/contract/auth-login.test.js passing*
- [x] T019 [US1] Implement POST /auth/password-reset-request endpoint in backend/src/routes/auth.js
  - *Status: Verified: generic response covered in tests/contract/auth-login.test.js*
- [ ] T020 [US1] Implement POST /auth/password-reset-confirm endpoint in backend/src/routes/auth.js
  - *Status: Not yet verified by a passing test*
- [x] T021 [US1] Add field-level validation errors for signup/login forms (FR-010)
  - *File paths: backend/src/validators/user_validator.js*
  - *Maps to: FR-001, FR-002, FR-003, FR-005*
  - *Status: Verified: API validation tests + frontend field-error tests passing*
- [x] T022 [US1] Add throttling to failed logins (FR-006)
  - *File paths: backend/src/middleware/login_throttle.js*
  - *Maps to: FR-006*
  - *Status: Verified: tests/integration/login-throttling.test.js passing*

**Checkpoint**: User Story 1 is testable independently. A new visitor can register and be signed in within 1 minute (SC-001).

---

## Phase 4: User Story 2 - Browse products and see sales and special offers (Priority: P1) ✅ **COMPLETED**

**Goal**: A visitor can browse products and clearly see which ones are on sale, with original price, discounted price, and the offer's end time.

**Independent Test**: Load the home page and a product list; confirm discounted products show sale badges and correct prices.

### Tests for User Story 2 (OPTIONAL - only if tests requested)

- [x] T023 [P] [US2] Contract test for GET /products in tests/contract/products-list.test.js
  - *Status: Verified in Jest run (11 suites earlier / 13 suites after model+service tests)*
- [x] T024 [P] [US2] Contract test for GET /products/{id} in tests/contract/product-detail.test.js
  - *Status: Verified in Jest run*
- [x] T025 [P] [US2] Integration test for browsing with offers in tests/integration/browse-offers.test.js
  - *Status: Verified in Jest run*

### Implementation for User Story 2

- [x] T026 [P] [US2] Create Product model with title, description, category, price, stock, status fields in backend/src/models/product.js
  - *Status: Verified: tests/unit/product-model.test.js passing*
- [x] T027 [P] [US2] Implement ProductService with getAll(), getById(), search(), listByCategory() methods in backend/src/services/product_service.js
  - *File paths: backend/src/services/product_service.js (`list()` is the getAll equivalent; `search()` and `listByCategory()` delegate to it)*
  - *Status: Verified: tests/unit/product-service.test.js + product contract tests passing*
- [x] T028 [P] [US2] Implement GET /products endpoint in backend/src/routes/products.js
  - *Status: Verified: tests/contract/products-list.test.js passing*
- [x] T030 [P] [US2] Implement sale badge, original price, discounted price, and savings percentage display in public/main.js and public/style.css
  - *File paths: public/main.js, public/style.css*
  - *Status: Verified: tests/integration/product-pages.test.js passing*
- [x] T031 [US2] Add offer start/end time display logic (auto-expire offers)
  - *File paths: backend/src/services/offer_service.js, backend/src/services/pricing.js, public/main.js*
  - *Maps to: FR-013, FR-014, FR-015*
  - *Status: Verified: tests/integration/browse-offers.test.js + tests/integration/product-pages.test.js passing*
- [x] T032 [US2] Implement category browsing and keyword search (FR-012)
  - *File paths: backend/src/routes/products.js, public/index.html, public/main.js*
  - *Maps to: FR-012*
  - *Status: Verified: tests/contract/products-list.test.js + tests/integration/product-pages.test.js passing*

**Checkpoint**: At this point, User Story 2 should work independently. A shopper can add a product to the cart in 2 clicks or taps from the product list, with the cart updating in under 1 second (SC-002).

---

## Phase 5: User Story 3 - Add products to the cart and manage it (Priority: P1) ✅ **COMPLETED**

**Goal**: A shopper can add products to a cart, change quantities, remove items, and see an accurate total including offers.

**Independent Test**: Add two different products, change one quantity, remove the other, and verify the total at each step.

### Tests for User Story 3 (OPTIONAL - only if tests requested)

- [x] T033 [P] [US3] Contract test for POST /cart/items in tests/contract/cart-add.test.js
- [x] T034 [P] [US3] Contract test for PUT /cart/items/{product_id} in tests/contract/cart-update.test.js
- [x] T035 [P] [US3] Contract test for DELETE /cart/items/{product_id} in tests/contract/cart-remove.test.js
- [x] T036 [P] [US3] Integration test for cart management journey in tests/integration/cart-journey.test.js

### Implementation for User Story 3

- [x] T037 [P] [US3] Create Cart model with user_id/session_id, items array in backend/src/models/cart.js
  - *Status: Verified: tests/unit/cart-model.test.js passing*
- [x] T038 [P] [US3] Implement CartService with addItem(), removeItem(), updateQuantity(), getTotal() methods in backend/src/services/cart_service.js
  - *Status: Verified: tests/unit/cart-service.test.js + cart contract/integration tests passing*
- [x] T039 [P] [US3] Implement POST /cart/items endpoint in backend/src/routes/cart.js
  - *Status: Verified: tests/contract/cart-add.test.js passing*
- [x] T040 [P] [US3] Implement PUT /cart/items/{product_id} endpoint in backend/src/routes/cart.js
  - *Status: Verified: tests/contract/cart-update.test.js passing*
- [x] T041 [P] [US3] Implement DELETE /cart/items/{product_id} endpoint in backend/src/routes/cart.js
  - *Status: Verified: tests/contract/cart-remove.test.js passing*
- [x] T042 [P] [US3] Cart count visible in header and immediate update (FR-020)
  - *File paths: public/main.js, public/*.html (`#cart-count` badge)*
  - *Maps to: FR-020*
  - *Status: Verified: tests/integration/cart-frontend.test.js + tests/integration/pages.test.js passing*
- [x] T043 [P] [US3] Line totals and cart total using current prices and active offers (FR-019)
  - *File paths: backend/src/services/cart_service.js, public/cart.html, public/main.js*
  - *Maps to: FR-019*
  - *Status: Verified: tests/integration/cart-journey.test.js + tests/integration/cart-frontend.test.js passing*
- [x] T044 [US3] Quantities limited to available stock (FR-022)
  - *File paths: backend/src/services/cart_service.js*
  - *Maps to: FR-022*
  - *Status: Verified: tests/contract/cart-add.test.js + tests/contract/cart-update.test.js passing*
- [x] T045 [US3] Prices and totals calculated by system, never trusted from browser (FR-023)
  - *File paths: backend/src/services/cart_service.js, public/main.js*
  - *Maps to: FR-023*
  - *Status: Verified: tests/contract/cart-add.test.js sends forged prices and server ignores them*

**Checkpoint**: At this point, User Story 3 should work independently. A shopper can add a product to the cart in 2 clicks or taps from the product list, with the cart updating in under 1 second (SC-002).

---

## Phase 6: User Story 4 - Add a new product (Priority: P2) ✅ **COMPLETED**

**Goal**: A signed-in seller can add a product with its details, images, price, stock, and optional offer.

**Independent Test**: Sign in as a seller, create a product, and confirm it appears in the public listing.

### Tests for User Story 4 (OPTIONAL - only if tests requested)

- [x] T046 [P] [US4] Contract test for POST /products in tests/contract/product-create.test.js
  - *Also: image validation contract tests in tests/contract/product-images.test.js*
  - *Status: Verified in Jest run*
- [x] T047 [P] [US4] Integration test for seller adding a product in tests/integration/seller-product.test.js
  - *Status: Verified in Jest run; frontend covered by tests/integration/seller-edit-frontend.test.js*

### Implementation for User Story 4

- [x] T048 [P] [US4] Implement POST /products endpoint with offer support (sale_price, discount_percentage, start_time, end_time)
  - *File paths: backend/src/routes/products.js, backend/src/services/offer_service.js, backend/src/services/product_service.js, backend/src/validators/product_validator.js*
  - *Maps to: FR-007, FR-013, FR-014, FR-015, FR-017*
  - *Status: Verified: tests/contract/product-create.test.js, tests/integration/seller-product.test.js passing*
- [x] T049 [P] [US4] Image upload validation and storage (valid image types, max size)
  - *File paths: backend/src/validators/product_validator.js, public/main.js, public/seller_edit.html (URL or client-side FileReader data URL; PNG/JPEG/WebP/GIF, 2 MB limit; stored in product record)*
  - *Maps to: FR-007, FR-010*
  - *Status: Verified: tests/contract/product-images.test.js, tests/integration/seller-edit-frontend.test.js passing*
- [x] T050 [US4] Seller can only edit/remove their own products (FR-008)
  - *File paths: backend/src/middleware/auth.js, backend/src/routes/products.js, backend/src/services/product_service.js, public/seller.html, public/main.js*
  - *Maps to: FR-008*
  - *Status: Verified: tests/contract/product-edit.test.js, tests/contract/product-remove.test.js, tests/integration/seller-dashboard.test.js, tests/integration/seller-edit-frontend.test.js passing*
- [x] T051 [US4] Form validation for required fields (empty title, negative price, non-numeric stock)
  - *File paths: backend/src/validators/product_validator.js, public/main.js*
  - *Maps to: FR-010*
  - *Status: Verified: tests/contract/product-create.test.js, tests/integration/seller-edit-frontend.test.js passing*

**Checkpoint**: At this point, User Stories 1-4 should all work independently. A seller can add a complete product in under 3 minutes (SC-003).

---

## Phase 7: User Story 5 - Edit an existing product (Priority: P2) ✅ **COMPLETED**

**Goal**: A seller can change the details, price, stock, images, and offer of products they own.

**Independent Test**: Edit a product's price and offer, then confirm the public page and any carts reflect the change.

### Tests for User Story 5 (OPTIONAL - only if tests requested)

- [x] T052 [P] [US5] Contract test for PUT /products/{id} in tests/contract/product-edit.test.js
- [x] T053 [P] [US5] Integration test for seller editing a product in tests/integration/seller-edit.test.js

### Implementation for User Story 5

- [x] T054 [P] [US5] Implement PUT /products/{id} endpoint with offer update support
  - *File paths: backend/src/routes/products.js, backend/src/services/product_service.js, backend/src/services/offer_service.js, public/main.js, public/seller_edit.html*
  - *Maps to: FR-008, FR-013*
  - *Status: Verified: tests/contract/product-edit.test.js, tests/integration/seller-edit.test.js, tests/integration/seller-edit-frontend.test.js passing*
- [x] T055 [US5] Two-edits-at-same-time conflict warning (second saver reviews before overwriting)
  - *File paths: backend/src/services/product_service.js, backend/src/routes/products.js, public/main.js*
  - *Maps to: FR-008*
  - *Status: Verified: 409 with current values in tests/contract/product-edit.test.js + tests/integration/seller-edit.test.js; frontend review flow in tests/integration/seller-edit-frontend.test.js*
- [x] T056 [US5] Stock set to zero → product shows as out of stock, cannot be added to cart (FR-011)
  - *File paths: backend/src/services/product_service.js, backend/src/services/cart_service.js, public/main.js*
  - *Maps to: FR-011*
  - *Status: Verified: tests/contract/product-edit.test.js (T056 test) passing; disabled Add to Cart in product card/detail*

**Checkpoint**: At this point, User Stories 1-5 should all work independently.

---

## Phase 8: User Story 6 - Remove a product (Priority: P2) ✅ **COMPLETED**

**Goal**: A seller can remove a product they own so it no longer appears in the store.

**Independent Test**: Remove a product and confirm it is gone from listings and search, and handled properly in existing carts.

### Tests for User Story 6 (OPTIONAL - only if tests requested)

- [x] T057 [P] [US6] Contract test for DELETE /products/{id} in tests/contract/product-remove.test.js
- [x] T058 [P] [US6] Integration test for seller removing a product in tests/integration/seller-remove.test.js

### Implementation for User Story 6

- [x] T059 [P] [US6] Implement DELETE /products/{id} endpoint with confirmation requirement
  - *File paths: backend/src/routes/products.js, backend/src/services/product_service.js, public/main.js, public/seller.html*
  - *Maps to: FR-009*
  - *Status: Verified: tests/contract/product-remove.test.js, tests/integration/seller-dashboard.test.js passing*
- [x] T060 [P] [US6] Product disappears from public pages and search (soft removal/hide, not delete)
  - *File paths: backend/src/services/product_service.js, backend/src/routes/products.js*
  - *Maps to: FR-009*
  - *Status: Verified: tests/contract/product-remove.test.js, tests/integration/seller-remove.test.js passing*
- [x] T061 [P] [US6] Removed product in existing carts shows as "no longer available" and excluded from total (FR-009)
  - *File paths: backend/src/services/cart_service.js, public/main.js, public/cart.html*
  - *Maps to: FR-009*
  - *Status: Verified: tests/integration/seller-remove.test.js, tests/integration/cart-frontend.test.js passing*
- [x] T062 [US6] Product can be restored within 30 days (FR-009)
  - *File paths: backend/src/services/product_service.js, backend/src/routes/products.js, public/main.js, public/seller.html*
  - *Maps to: FR-009*
  - *Status: Verified: tests/contract/product-remove.test.js, tests/integration/seller-remove.test.js, tests/integration/seller-dashboard.test.js passing*

**Checkpoint**: At this point, User Stories 1-6 should all work independently.

---

## Phase 9: User Story 7 - Polished, interactive UI with local hover glow (Priority: P2) ✅ **COMPLETED**

**Goal**: Every interactive control gives immediate visual feedback on hover: only the area around the mouse pointer glows or darkens, not the entire control.

**Independent Test**: Move the pointer across several buttons and confirm a soft glow or darkening follows the pointer inside the button while the rest stays unchanged.

### Tests for User Story 7 (OPTIONAL - only if tests requested)

- [x] T063 [P] [US7] Accessibility test for focus indicators (WCAG 2.1 AA, SC-009)
  - *File paths: tests/unit/hover-effects.test.js, tests/integration/hover-effects.test.js*
  - *Status: Verified in Jest run*
- [x] T064 [P] [US7] Reduced-motion media query test (effect simplifies to static highlight)
  - *File paths: tests/unit/hover-effects.test.js, tests/integration/hover-effects.test.js*
  - *Status: Verified in Jest run*
- [x] T065 [P] [US7] Touch device press effect test
  - *File paths: tests/integration/hover-effects.test.js*
  - *Status: Verified in Jest run*

### Implementation for User Story 7

- [x] T066 [P] [US7] Implement localized hover glow/darken effect following pointer within button element
  - *File paths: public/hover_effects.css, public/main.js, public/*.html*
  - *Maps to: FR-024, FR-025, FR-026*
  - *Status: Verified: tests/unit/hover-effects.test.js + tests/integration/hover-effects.test.js passing*
- [x] T067 [P] [US7] Implement keyboard-focus focus indicator (not hover-only)
  - *File paths: public/hover_effects.css*
  - *Maps to: FR-026, SC-009*
  - *Status: Verified: :focus-visible rules in tests/unit/hover-effects.test.js + focusable controls in tests/integration/hover-effects.test.js*
- [x] T068 [P] [US7] Implement touch device press effect (brief visual feedback)
  - *File paths: public/hover_effects.css, public/main.js*
  - *Maps to: FR-026*
  - *Status: Verified: tests/integration/hover-effects.test.js (touch pointerdown/pointerup/pointercancel)*
- [x] T069 [P] [US7] Implement reduce-motion media query (simplify to static highlight, no animation)
  - *File paths: public/hover_effects.css, public/main.js*
  - *Maps to: FR-026*
  - *Status: Verified: tests/unit/hover-effects.test.js + tests/integration/hover-effects.test.js*
- [x] T070 [P] [US7] Disable hover effects on disabled buttons
  - *File paths: public/hover_effects.css, public/main.js*
  - *Maps to: FR-026*
  - *Status: Verified: tests/unit/hover-effects.test.js (`:disabled`/`aria-disabled`) + tests/integration/hover-effects.test.js (disabled Add to Cart ignored)*
- [x] T071 [P] [US7] Ensure no visible lag, layout shift, or reduced text contrast during effect (under 300ms fade)
  - *File paths: public/hover_effects.css, public/main.js*
  - *Maps to: FR-026, SC-005, SC-008*
  - *Status: Verified: 150-180 ms transitions, pseudo-element beneath content in tests/unit/hover-effects.test.js*
- [x] T072 [P] [US7] Apply consistent glow/darken effects across all interactive elements (Add to Cart, Sign in, Edit, Remove, offer banners, product cards)
  - *File paths: public/hover_effects.css, public/main.js, public/*.html*
  - *Maps to: FR-027, FR-028*
  - *Status: Verified: tests/unit/hover-effects.test.js + tests/integration/hover-effects.test.js (buttons, links, cards, offer banners)*

**Checkpoint**: At this point, all 7 user stories should work independently. All interactive elements pass keyboard-navigation and contrast checks (WCAG 2.1 AA, SC-009).

---

## Final Phase: Polish & Cross-Cutting Concerns ⏳ **PENDING**

**Purpose**: Improvements that affect multiple user stories

- [ ] T073 [P] Documentation updates in docs/
- [ ] T074 Code cleanup and refactoring
- [ ] T075 Performance optimization across all stories
  - *Target: LCP under 2.5s on mid-range phone over 4G (constitution Art VI.1)*
- [x] T076 [P] Additional unit tests (if requested) in tests/unit/
  - *File paths: tests/unit/user-model.test.js, product-model.test.js, product-service.test.js, cart-model.test.js, cart-service.test.js, hover-effects.test.js, color-contrast.test.js*
  - *Status: Verified in Jest run*
- [ ] T077 [P] Security hardening (constitution Art III: OWASP Top 10, rate limiting, secrets management)
  - *Status: Partially implemented and tested (bcrypt, JWT, login throttling, helmet CSP, field validation); full OWASP review not performed*
- [ ] T078 Run quickstart.md validation
- [x] T079 Run WCAG 2.1 AA accessibility audit
  - *File paths: tests/integration/accessibility.test.js, tests/unit/color-contrast.test.js, tests/helpers/axe.js*
  - *Status: Verified: axe-core audit of all pages/states reports 0 violations; WCAG AA contrast checks pass*

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - blocks all user stories
- **User Stories (Phases 3-9)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5 → P6 → P7)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - MVP slice, no dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational - May integrate with US1 cart data
- **User Story 3 (P1)**: Can start after Foundational - Depends on US1 cart model; independent testable
- **User Story 4 (P2)**: Can start after Foundational - Depends on auth framework from US1
- **User Story 5 (P2)**: Can start after Foundational - Depends on US4 product model; seller auth
- **User Story 6 (P2)**: Can start after Foundational - Depends on US4 product model; seller auth
- **User Story 7 (P2)**: Can start after Foundational - Depends on UI component library; affects all stories

### Parallel Opportunities

- Setup tasks [P] can run in parallel
- Foundational tasks [P] can run in parallel
- Once Foundational phase completes, User Stories 1-7 can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (accounts and sign-in) ← **MVP**
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Add User Story 5 → Test independently → Deploy/Demo
8. Add User Story 6 → Test independently → Deploy/Demo
9. Add User Story 7 → Test independently → Deploy/Demo
10. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (accounts/sign-in) ← **MVP**
   - Developer B: User Story 2 (browse/offers)
   - Developer C: User Story 3 (cart management)
   - Developer D: User Story 4 (add product)
   - Developer E: User Story 5 (edit product)
   - Developer F: User Story 6 (remove product)
   - Developer G: User Story 7 (polished UI)
3. Stories complete and integrate independently

---
*Task list generated from spec.md user stories, plan.md technical context, data-model.md entity definitions, and contracts/ API specifications. All tasks follow the strict checklist format: `- [x] [TaskID] [P?] [Story?] Description with file path*`
