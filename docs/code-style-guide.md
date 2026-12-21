# Code Style Guide: Storefront MVP

## JavaScript Style
- Use `const` for constants, `let` for mutable variables
- Arrow functions for concise callbacks
- Template literals for string interpolation
- Destructuring for object parameter extraction
- Early returns to avoid nested if-else chains
- JSDoc comments for all public functions

## CSS Style
- BEM-style naming: `.element__element--modifier`
- CSS variables for colors, spacing, breakpoints
- Mobile-first media queries
- Logical properties where appropriate
- `transition: all 0.2s ease` for hover effects
- `outline` for focus states, not `border`

## HTML Style
- Semantic HTML5 elements: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`
- Accessible attributes: `aria-label`, `role`, `tabindex`
- Form labels associated with inputs via `<label>` element
- Skip links for keyboard navigation
- UTF-8 charset, viewport meta tag

## File Organization
- `backend/src/`: Express routes, models, services, middleware
- `frontend/src/styles/`: CSS stylesheets
- `frontend/src/scripts/`: JavaScript behavior
- `docs/`: Documentation files
- `tests/unit/`: Unit test files
- `tests/integration/`: Integration test files

## Naming Conventions
- Functions: camelCase `calculateTotal()`
- Variables: camelCase `productPrice`
- Constants: UPPER_SNAKE_CASE `MAX_STOCK`
- Files: kebab-case `product-service.js`
- Classes: PascalCase `ProductCard`

## Error Handling
- Try/catch blocks with specific error types
- User-friendly error messages (no sensitive info)
- HTTP status codes: 400 for bad request, 401 unauthorized, 404 not found, 500 server error
- Error logging to console with stack trace (development) or error service (production)

## Testing Guidelines
- Jest tests: `.test.js` files in `tests/unit/`
- pytest tests: `.py` files in `tests/unit/`
- Test coverage target: 90%+
- Each test file should have: setup, test cases, teardown
- Mock external dependencies (database, APIs)
- Arrange-Act-Assert pattern for all tests