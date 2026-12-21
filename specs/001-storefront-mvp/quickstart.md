# Quickstart: Storefront MVP

**Created**: 2026-12-20
**Purpose**: Local development setup and demo workflow for the Storefront MVP feature.

## Prerequisites

- Node.js 18+ (or Python 3.11+ if choosing Node backend)
- PostgreSQL 15+ running locally
- npm 9+ or yarn 1.22+
- Git

## Installation

### 1. Database Setup

```bash
# Create the database
createdb storefront_mvp

# Apply migrations (run after setting up the ORM)
psql -d storefront_mvp -f db/migrations/001_initial_schema.sql
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Environment configuration
cp .env.example .env
# Edit .env with your settings:
# - DATABASE_URL=postgresql://localhost/storefront_mvp
# - JWT_SECRET=your-super-secret-key
# - EMAIL_SERVICE=your-email-service
# - EMAIL_FROM=no-reply@yourstore.com

# Run database migrations
npm run db:migrate

# Start the development server
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Environment configuration
cp .env.example .env
# Edit .env if needed (API_BASE_URL typically)

# Start the development server
npm run dev
```

## Demo Workflow

### 1. Start the application

```bash
# From root (if using a monorepo or orchestration script)
docker-compose up -d  # starts PostgreSQL and any services

# Or individually:
# Start backend
cd backend && npm run dev

# Start frontend (in another terminal)
cd frontend && npm run dev
```

### 2. Create a seller account

1. Open the application at `http://localhost:3000`
2. Click "Sign Up" 
3. Fill the form: name, email, password
4. Submit — account created; you're automatically signed in as a buyer
5. To switch to seller mode: go to account settings → "Enable Seller Mode" (no admin approval needed per assumptions)

### 3. Add a product (as seller)

1. Navigate to "My Products" / "Sell"
2. Click "Add Product"
3. Fill the form:
   - Title: "Handwoven Cotton Bag"
   - Description: "Traditional handwoven bag, natural cotton, one size"
   - Category: " bags" (or create new)
   - Regular price: 25.00
   - Stock quantity: 50
   - Upload at least one product image (JPG/PNG, under 5MB)
   - Optionally: set a sale price (e.g., 20.00) with start/end dates
4. Submit — product created and visible in the store

### 4. Browse products (as buyer)

1. Visit the home page
2. View the "Sales & Special Offers" section — products with active offers show badges, struck-through regular price, discounted price, and savings percentage
3. Browse product list by category or search by keyword
4. Click on a product to see details, images, price, stock status, and Add to Cart button

### 5. Add to cart and checkout (conceptual — checkout/payment out of scope)

1. Click "Add to Cart" on a product
2. Cart count updates in the header
3. View cart — see line total, cart total with current prices and active offers
4. Remove items, change quantities
5. (Checkout flow separate — out of scope for this MVP)

### 6. Sign out and back in (cart persistence)

1. While signed in, add items to cart
2. Sign out (session ends)
3. Sign back in with the same account
4. Cart is preserved and merged with any guest cart — items still present

## Available Scripts

### Backend

```bash
npm run dev       # Start development server with hot reload
npm run db:migrate  # Run database migrations
npm run db:reset   # Reset database and reapply migrations
npm test           # Run backend tests (pytest)
```

### Frontend

```bash
npm run dev       # Start development server with hot reload
npm test           # Run frontend tests (Jest + React Testing Library)
npm run lint      # Run linting
```

## Notes

- **Offers**: Products with active offers show a sale badge, original price (struck through), discounted price, and savings percentage. Offers auto-start and auto-end at their set times.
- **Stock**: Products with zero stock show "Out of stock" and cannot be added to cart.
- **Hover effects**: Interactive elements (buttons, links, cards, icons) provide a localized glow/darken effect that follows the pointer within the element (not the whole element). Effects fade out under 300ms when pointer leaves. Reduced-motion users get a static highlight.
- **WCAG 2.1 AA**: All interactive elements pass keyboard-navigation and contrast checks.
- **This MVP does not include**: checkout/payment, order tracking, reviews/ratings, wishlist, admin panel, seller payouts, multi-language support, coupon codes.