# Feature Specification: Storefront MVP (Accounts, Products, Cart, Offers, Interactive UI)

**Feature Branch**: `001-storefront-mvp`  
**Created**: 2026-12-20  
**Status**: Draft  
**Input**: "A marketplace website like Amazon/Daraz with sign in / log in, add to cart, add product, edit product, remove product, a polished UI where hovering a button makes only a spot of it glow or darken (not the whole button), and sales / special offers."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account and sign in (Priority: P1)

A visitor can create an account and sign in or log in so that their cart, products, and orders are tied to them.

**Why this priority**: Every other feature (cart persistence, product management) depends on knowing who the user is.

**Independent Test**: Register a new account, log out, log back in, and confirm the same account is shown.

**Acceptance Scenarios**:

1. **Given** a visitor with no account, **When** they submit a valid name, email, and password on the sign-up form, **Then** an account is created and they are signed in.
2. **Given** a registered user, **When** they enter correct credentials on the login form, **Then** they are signed in and returned to the page they came from.
3. **Given** a registered user, **When** they enter a wrong password, **Then** they see a clear, non-revealing error ("Email or password is incorrect") and are not signed in.
4. **Given** a signed-in user, **When** they choose Log out, **Then** their session ends and protected pages require sign-in again.
5. **Given** a user who forgot their password, **When** they request a reset with their email, **Then** they receive a reset link that lets them set a new password.
6. **Given** a visitor trying to register with an email already in use, **Then** they are told the email is taken and no duplicate account is created.

### User Story 2 - Browse products and see sales and special offers (Priority: P1)

A visitor can browse products and clearly see which ones are on sale, with original price, discounted price, and the offer's end time.

**Why this priority**: Browsing with visible offers is the core storefront value and drives purchases.

**Independent Test**: Load the home page and a product list; confirm discounted products show sale badges and correct prices.

**Acceptance Scenarios**:

1. **Given** products exist, **When** a visitor opens the home page, **Then** they see a featured "Sales & Special Offers" section and a general product list.
2. **Given** a product has an active offer, **When** it is shown anywhere, **Then** it displays a sale badge, the struck-through original price, the discounted price, and the percentage saved.
3. **Given** an offer has an end date, **When** the end time passes, **Then** the product returns to its regular price automatically and the badge disappears.
4. **Given** an offer with a countdown, **When** a visitor views it, **Then** the remaining time is visible and accurate.
5. **Given** a visitor opens a product, **Then** they see its images, title, description, price (and offer if any), stock status, and an Add to Cart button.
6. **Given** there are no active offers, **Then** the offers section is hidden rather than shown empty.

### User Story 3 - Add products to the cart and manage it (Priority: P1)

A shopper can add products to a cart, change quantities, remove items, and see an accurate total including offers.

**Why this priority**: The cart is the step between browsing and buying.

**Independent Test**: Add two different products, change one quantity, remove the other, and verify the total at each step.

**Acceptance Scenarios**:

1. **Given** a product in stock, **When** the shopper selects Add to Cart, **Then** it appears in the cart, the cart count updates immediately, and a brief confirmation is shown.
2. **Given** a product already in the cart, **When** they add it again, **Then** its quantity increases instead of creating a duplicate line.
3. **Given** items in the cart, **When** the shopper changes a quantity, **Then** the line total and cart total update instantly.
4. **Given** a requested quantity above available stock, **Then** the quantity is limited to what is available and the shopper is told why.
5. **Given** items in the cart, **When** the shopper removes one, **Then** it disappears and the total is recalculated.
6. **Given** a signed-out visitor who adds items, **When** they later sign in, **Then** their cart is kept and merged with any cart saved on their account.
7. **Given** a product's price or offer changed after it was added, **When** the shopper views the cart, **Then** the current price is shown and any change is pointed out.
8. **Given** an empty cart, **Then** a friendly empty state with a link back to shopping is shown.

### User Story 4 - Add a new product (Priority: P2)

A signed-in seller can add a product with its details, images, price, stock, and optional offer.

**Why this priority**: Without listings the store has nothing to sell, but it can be seeded manually for the earliest demo.

**Independent Test**: Sign in as a seller, create a product, and confirm it appears in the public listing.

**Acceptance Scenarios**:

1. **Given** a signed-in seller, **When** they open Add Product and submit title, description, category, price, stock quantity, and at least one image, **Then** the product is created and visible in the store.
2. **Given** a required field is missing or invalid (empty title, negative price, non-numeric stock), **Then** the form shows a specific error next to that field and nothing is saved.
3. **Given** a seller sets a sale price and an offer start and end time, **Then** the product shows the offer during that window only.
4. **Given** an uploaded file that is not a valid image or is too large, **Then** it is rejected with a clear message.
5. **Given** a visitor or buyer without seller permission, **When** they try to reach Add Product, **Then** access is denied.

### User Story 5 - Edit an existing product (Priority: P2)

A seller can change the details, price, stock, images, and offer of products they own.

**Independent Test**: Edit a product's price and offer, then confirm the public page and any carts reflect the change.

**Acceptance Scenarios**:

1. **Given** a seller viewing their own product, **When** they choose Edit, **Then** a form opens pre-filled with its current values.
2. **Given** valid changes, **When** they save, **Then** the product page and listings show the new values right away.
3. **Given** a seller who does not own the product, **When** they try to edit it, **Then** access is denied.
4. **Given** two edits at the same time, **Then** the second saver is warned that the product changed and must review before overwriting.
5. **Given** stock is set to zero, **Then** the product shows as out of stock and cannot be added to a cart.

### User Story 6 - Remove a product (Priority: P2)

A seller can remove a product they own so it no longer appears in the store.

**Independent Test**: Remove a product and confirm it is gone from listings and search, and handled properly in existing carts.

**Acceptance Scenarios**:

1. **Given** a seller viewing their own product, **When** they choose Remove, **Then** they must confirm before anything happens.
2. **Given** they confirm, **Then** the product disappears from public pages and search.
3. **Given** the removed product is already in shoppers' carts, **Then** those carts show it as no longer available and exclude it from the total.
4. **Given** the product appears in past orders, **Then** order history still shows it (removal hides it; it does not erase history).
5. **Given** a seller removed a product by mistake, **Then** they can restore it within 30 days.

### User Story 7 - Polished, interactive UI with local hover glow (Priority: P2)

Every interactive control (buttons, links, cards, icons) gives immediate visual feedback on hover: only the area around the mouse pointer glows or darkens, not the entire control.

**Why this priority**: The user wants a premium look and feel; it differentiates the site, but it layers on top of working functionality.

**Independent Test**: Move the pointer across several buttons and confirm a soft glow or darkening follows the pointer inside the button while the rest stays unchanged.

**Acceptance Scenarios**:

1. **Given** a primary button, **When** the pointer moves over it, **Then** a soft glow centered on the pointer position appears and follows the pointer; the rest of the button keeps its normal appearance.
2. **Given** a light-colored or secondary button, **When** hovered, **Then** a localized darkening (instead of a glow) follows the pointer.
3. **Given** the pointer leaves a button, **Then** the effect fades out smoothly (under 300 ms).
4. **Given** a keyboard user, **When** a control receives focus, **Then** a clearly visible focus indicator appears (accessibility is not hover-only).
5. **Given** a touch device with no hover, **When** a control is pressed, **Then** an equivalent brief press effect is shown.
6. **Given** a user with "reduce motion" enabled, **Then** the effect is simplified to a static highlight with no animation.
7. **Given** disabled buttons, **Then** no hover effect appears.
8. **Given** the effect is running, **Then** it must not cause visible lag, layout shift, or reduced text contrast.
9. **Given** any page, **Then** the glow and darken effects are applied consistently across all interactive elements (Add to Cart, Sign in, Edit, Remove, offer banners, product cards).

## Edge Cases

- Network drops while adding to cart or saving a product: the user sees a retry option and no duplicate is created.
- A shopper rapidly clicks Add to Cart: quantity increases once per click up to stock; no corrupted totals.
- Product price changes while a shopper is viewing it: the latest price is shown on the next refresh and always in the cart.
- Offer expires while the product is in the cart: the cart reprices to the regular price and says so.
- Very long titles, descriptions, or many images do not break layouts.
- Sign-in sessions that expire mid-action preserve the cart and ask the user to sign in again.
- Repeated failed logins are temporarily throttled.

## Requirements *(mandatory)*

### Functional Requirements

**Accounts**
- **FR-001**: Visitors MUST be able to register with name, email, and password.
- **FR-002**: Users MUST be able to log in and log out; sign-in and login options MUST be reachable from every page header.
- **FR-003**: Users MUST be able to reset a forgotten password by email.
- **FR-004**: The system MUST distinguish at least two roles: **Buyer** and **Seller** (Admin is out of scope for this feature).
- **FR-005**: Protected actions (add/edit/remove product, checkout) MUST require sign-in and the correct role.
- **FR-006**: Failed logins MUST be throttled and error messages MUST NOT reveal whether an email exists.

**Products**
- **FR-007**: Sellers MUST be able to add a product with title, description, category, price, stock quantity, and one or more images.
- **FR-008**: Sellers MUST be able to edit and remove only their own products.
- **FR-009**: Removal MUST require confirmation, hide the product from the public, preserve order history, and be restorable for 30 days.
- **FR-010**: All product input MUST be validated with field-level error messages.
- **FR-011**: Products with zero stock MUST show "Out of stock" and MUST NOT be addable to the cart.
- **FR-012**: Visitors MUST be able to browse products by category and search by keyword.

**Sales and special offers**
- **FR-013**: A product MUST support an optional offer with a sale price (or percentage off), a start time, and an end time.
- **FR-014**: Active offers MUST show a sale badge, original price, discounted price, and savings percentage everywhere the product appears.
- **FR-015**: Offers MUST start and end automatically at their set times without manual action.
- **FR-016**: The home page MUST feature a "Sales & Special Offers" section listing products with active offers.
- **FR-017**: The sale price MUST be lower than the regular price; invalid offers MUST be rejected.

**Cart**
- **FR-018**: Shoppers MUST be able to add a product to the cart, change its quantity, and remove it.
- **FR-019**: The cart MUST show line totals and a cart total using current prices and active offers.
- **FR-020**: The cart count MUST be visible in the header and update immediately.
- **FR-021**: The cart MUST persist across sessions for signed-in users and be merged with the guest cart upon sign-in.
- **FR-022**: Quantities MUST NOT exceed available stock.
- **FR-023**: Prices and totals MUST always be calculated by the system, never trusted from the browser.

**Interface**
- **FR-024**: Every button, link, card, and icon MUST provide a localized hover effect (glow or darkening that follows the pointer within the element, not filling the whole element).
- **FR-025**: The effect type (glow vs darken) MUST be chosen per element so contrast and readability stay acceptable.
- **FR-026**: Hover effects MUST have keyboard-focus, touch-press, and reduced-motion equivalents.
- **FR-027**: The site MUST be fully usable on phones, tablets, and desktops, designed mobile-first.
- **FR-028**: The UI MUST follow a single consistent visual style (colors, spacing, typography, icons) across all pages.
- **FR-029**: Loading, empty, success, and error states MUST be designed for every screen.

## Key Entities

- **User**: a person with an account; has a name, email, credentials, and a role (Buyer or Seller).
- **Product**: an item for sale; has title, description, category, images, regular price, stock quantity, status (active, out of stock, removed), and an owning Seller.
- **Offer**: a time-limited discount attached to a Product; has sale price or percentage, start time, and end time.
- **Category**: a grouping used for browsing and filtering products.
- **Cart**: a collection of items belonging to a User (or a guest session) with a calculated total.
- **Cart Item**: a Product in a Cart with a quantity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new visitor can register and be signed in within 1 minute.
- **SC-002**: A shopper can add a product to the cart in 2 clicks or taps from the product list, with the cart updating in under 1 second.
- **SC-003**: A seller can add a complete product in under 3 minutes.
- **SC-004**: 95% of testers can find the Sales & Special Offers section and identify a discounted price without help.
- **SC-005**: The hover effect begins within 50 ms of the pointer entering a control and never causes visible lag or layout shift.
- **SC-006**: Pages are interactive in under 3 seconds on a mid-range phone on a typical mobile connection.
- **SC-007**: Cart totals are correct in 100% of tested combinations of quantities, offers, and removals.
- **SC-008**: Zero cases of one seller editing or removing another seller's product in testing.
- **SC-009**: All interactive elements pass keyboard-navigation and contrast checks (WCAG 2.1 AA).

## Assumptions

- This feature delivers the storefront foundation; payment, checkout, orders, and delivery are separate later specs.
- Email and password sign-in is sufficient for the first release; social login can be added later.
- Sellers and buyers use the same sign-up; a user becomes a Seller by enabling seller mode (no manual approval in this version).
- **One currency (USD) is used at launch, configurable per market later**.
- **English language support; other languages (including Urdu/RTL) added later per constitution**.
- **Product does not support variants (size/color) in MVP; single SKU only; variants considered for future version**.
- Product images are uploaded by the seller; no external image import.
- "Glow or darken on hover, not the whole button" is interpreted as a soft spotlight that follows the pointer inside the element.
- Remove means soft removal (hidden, restorable for 30 days), not permanent deletion.
- Offers are set per product by the seller; store-wide or coupon-based promotions are out of scope.

## Open Questions *(3 maximum — remaining for future clarification)*

- [NEEDS CLARIFICATION: Should sellers need admin approval before their products go live?]
- [NEEDS CLARIFICATION: Is the hover effect meant as a pointer-following spotlight (assumed), or a glow on a fixed part of the button, such as its edge or an icon?]
- [NEEDS CLARIFICATION: Should guests be able to add to the cart without signing in (assumed yes)?]

*Two [NEEDS CLARIFICATION] markers were resolved with informed guesses during spec creation and are recorded in the Assumptions section above (currency = USD only at launch; product variants not supported in MVP).*

## Out of Scope

Checkout and payment, order tracking, reviews and ratings, wishlist, admin panel, seller payouts, multi-language support, and coupon codes.