# Implementation Guide: Storefront MVP

## Overview
This document provides implementation guidance for the Storefront MVP feature, covering all user stories from accounts and product management to the polished interactive UI.

## Table of Contents
1. [Setup and Configuration](#setup-and-configuration)
2. [User Authentication](#user-authentication)
3. [Product Management](#product-management)
4. [Cart Management](#cart-management)
5. [Product Removal](#product-removal)
6. [Polished UI](#polished-ui)
7. [Performance and Accessibility](#performance-and-accessibility)
8. [Security Considerations](#security-considerations)

## 1. Setup and Configuration
### 1.1 Project Initialization
- Initialize npm project: `npm init -y`
- Install dependencies: `npm install express pg bcrypt helmet cors dotenv jsonwebtoken`
- Create `.env` file with DATABASE_URL, JWT_SECRET, BCRYPT_SALT
- Initialize PostgreSQL database and run migrations

### 1.2 Frontend Setup
- Create directory structure: `frontend/src`, `frontend/src/components`, `frontend/src/pages`, `frontend/src/styles`
- Install no dependencies (plain HTML/CSS/JavaScript)
- Include `hover-glow.js` and `hover-effects.css` in index.html

### 1.3 Database Configuration
- Set up PostgreSQL database connection via Sequelize
- Define models: User, Product, Offer, Category, Cart, CartItem
- Run migrations to create database tables

## 2. User Authentication
### 2.1 User Registration
- Endpoint: POST /api/auth/signup
- Required fields: name, email, password
- Validation: minimum name length (2 chars), email format, password minimum length (6 chars)
- Response: user object + JWT token
- Error handling: email already in use, validation errors

### 2.2 User Login
- Endpoint: POST /api/auth/login
- Required fields: email, password
- Validation: correct credentials, throttled failed attempts
- Response: JWT token + user object
- Error handling: invalid credentials (non-revealing error message)

### 2.3 Password Management
- Forgot password: POST /api/auth/password-reset-request
- Reset password: POST /api/auth/password-reset-confirm
- Error handling: non-revealing error messages, token validation

### 2.4 Authentication Middleware
- `verifyToken`: validates JWT and attaches user to req.user
- `verifySeller`: checks req.user.role === 'seller'
- `verifyBuyer`: checks req.user.role === 'buyer'
- Protects routes: add/edit/remove product, checkout

### 2.4 Security Enhancements
- Rate limiting: 100 requests per 15 minutes per IP
- Password hashing: bcrypt with configurable salt rounds
- No password display in logs or error messages
- Secure cookie/httpOnly flags for JWT tokens

## 3. Product Management
### 3.1 Product CRUD Operations
- **Create**: POST /api/products with title, description, category, price, stock, optional offer
- **Read**: GET /api/products (with category, on_sale, search filters)
- **Read single**: GET /api/products/:id
- **Update**: PUT /api/products/:id (seller's own products only)
- **Soft Remove**: DELETE /api/products/:id (sets status to 'removed', hides from public, restorable for 30 days)

### 3.2 Product Validation
- Required fields: title (min 3 chars), description, price (> 0), stock (>= 0)
- Price validation: sale_price < regular_price
- Stock validation: negative stock not allowed
- Offer validation: either sale_price OR discount_percentage, not both

### 3.3 Product Search and Browsing
- Category filtering: GET /api/products?category=x
- Keyword search: GET /api/products?q=search-term
- On-sale filtering: GET /api/products?on_sale=true
- Product details include: title, description, price, sale price, discount %, stock status, offer badge

### 3.4 Offer Management
- Optional offer per product: sale_price OR discount_percentage
- Offer time range: offer_start and offer_end timestamps
- Automatic offer expiration: offers end automatically at their set time
- Offer display: sale badge, struck-through price, discounted price, savings percentage

## 4. Cart Management
### 4.1 Cart Operations
- **Add to cart**: POST /api/cart/items with product_id and quantity
- **Update quantity**: PUT /api/cart/items/:product_id with new quantity
- **Remove from cart**: DELETE /api/cart/items/:product_id
- **View cart**: GET /api/cart (with items, subtotal, total)

### 4.2 Cart Rules
- Quantity limited to available stock (FR-022)
- Prices calculated by system, not trusted from browser (FR-023)
- Cart persists for signed-in users, merges with guest cart on sign-in (FR-021)
- Cart count visible in header, updates immediately (FR-020)
- Line totals and cart total using current prices and active offers (FR-019)

### 4.3 Cart Item Structure
- product_id: UUID
- product_title: String
- quantity: Integer (>= 1, <= stock)
- unit_price: Decimal (price at time of addition)
- line_total: unit_price * quantity

## 5. Polished Interactive UI
### 5.1 Hover Effect Implementation
- Localized glow/darken effect following pointer within element
- Not the entire button/element glow/darken
- Fade out under 300ms when pointer leaves
- Different effect: glow for primary buttons, darken for light buttons
- :focus-visible outline for keyboard users (WCAG 2.1 AA)
- @media (hover: none) gives brief :active press effect for touch
- @media (prefers-reduced-motion: reduce) gives static highlight, no animation
- No effect on [disabled] buttons

### 5.2 Visual Design
- Consistent visual style across all pages
- Color palette: primary (darkened on hover), secondary (lightened on hover)
- Typography: readable fonts, proper line height
- Spacing: consistent margin/padding across elements
- Icons: shared icon set, scalable vector icons

### 5.3 Responsive Design
- Mobile-first approach
- Grid layout: 1 column on mobile, 2 columns on tablet, 3 columns on desktop
- Image optimization: serve WebP/AVIF formats
- Touch target minimum: 48px x 48px

### 5.4 Accessibility
- WCAG 2.1 AA compliance
- Keyboard navigation: Tab order, focus indicators
- Color contrast: minimum 4.5:1 ratio
- Text resizing: page zoom works without breaking layout
- ARIA labels where needed

### 5.5 Performance
- LCP under 2.5s on mid-range phone over 4G
- API p95 under 300ms for catalog reads
- Lazy-load images, serve WebP/AVIF
- Minimal JavaScript, no framework overhead
- Cache static assets

### 5.5 Error States
- Loading states for all async operations
- Empty states with helpful messages
- Error states with user-friendly messages
- Validation errors with field-specific messages

## 6. Security Considerations
### 6.1 OWASP Top 10 compliance
- Input validation on server side
- Output encoding/XSS prevention
- SQL parameterized queries (Sequelize)
- Rate limiting on login endpoints
- Secure password hashing (bcrypt)
- Secure JWT tokens with httpOnly cookies

### 6.2 Data Protection
- No floating point for money (use integer cents)
- No overselling (stock decremented atomically)
- Audit log of all state changes
- GDPR-compliant data handling
- User data deletion capability

### 6.3 Session Management
- JWT tokens with expiration
- Refresh token rotation
- Session timeout (24 hours default)
- Concurrent session control
- Logout invalidates all sessions

## 7. Testing
### 7.1 Unit Tests
- Jest tests for backend services
- pytest tests for frontend utilities
- Test coverage target: 90%+

### 7.2 Integration Tests
- End-to-end user journeys
- API endpoint tests
- Cart flow tests
- Product management tests

### 7.3 Accessibility Tests
- WCAG 2.1 AA compliance checks
- Screen reader testing
- Keyboard navigation tests
- Color contrast verification

## 8. Deployment
### 8.1 Production Checklist
- Database migrations run
- Environment variables configured
- SSL/TLS enabled
- Error logging setup
- Performance monitoring enabled
- Backup strategy configured

### 8.2 Deployment Commands
- `npm run build` (if using framework)
- `npm run migrate` (run database migrations)
- `npm start` (start production server)
- `npm test` (run test suite)

## 9. Maintenance
### 9.1 Regular Tasks
- Security patch updates
- Database backup verification
- Log rotation
- Performance metric monitoring
- User feedback collection

### 9.2 Feature Extensions
- Multi-language support (future)
- Multi-currency support (future)
- Advanced analytics (future)
- Social login (future)