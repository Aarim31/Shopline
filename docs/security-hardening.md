# Security Hardening: Storefront MVP

## Constitution Compliance (Art III)
This section addresses constitution Art III security requirements:
- Art III.2: Input validation on server, output escaping, parameterized queries
- Art III.3: No storage of raw card numbers or CVV (Stripe/PCI compliance out of scope)
- Art III.4: No secrets in repo, logs, or client bundles; use environment variables
- Art III.5: Collect minimum necessary data, mask PII in logs, support data export/deletion
- Art III.6: Rate limiting, CAPTCHA/bot protection on signup/login, reviews, checkout
- Art III.7: File upload validation, re-encode images, store outside web root, serve via CDN

## 1. Input Validation & Output Encoding
### 1.1 Server-Side Validation
- All user inputs validated with strict whitelists
- No floating point for money (use integer cents)
- Price must be > 0 and < regular price
- Stock must be >= 0
- Email format validation
- No SQL injection (parameterized queries via Sequelize)
- No XSS (output encoding via DOMPurify or manual escaping)

### 1.2 Output Encoding
- HTML-escape all user-generated content before rendering
- Use `textContent` instead of `innerHTML` when possible
- If `innerHTML` is required, escape special characters: `<`, `>`, `&`, `"`, `'`
- Content Security Policy (CSP) header: `default-src 'self'; script-self; style-self`

### 1.3 Parameterized Queries
- All database queries via Sequelize (no raw SQL string concatenation)
- Migrations via Sequelize migration system
- No raw SQL in route handlers

### 1.3 Content Security Policy
```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://cdn.jsdelivr.net;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data:;
  connect-self;
  frame-ancestors 'none';
  block-all-mixed-content;
```

### 1.4 CSP Implementation (Express example)
```javascript
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-self",
    "frame-ancestors 'none'",
    "block-all-mixed-content"
  ].join('; '));
  next();
});
```

### 2. Authentication & Session Security
#### 2.1 Password Security
- bcrypt with configurable salt rounds (BCRYPT_SALT env var, default 12)
- No plaintext password storage ever
- Password strength validation (min 6 characters)
- Password expiration: not required for MVP, but documented for future
- No password display in logs or error messages

#### 2.2 Session Management
- JWT tokens with expiration (24 hours default)
- Token storage: httpOnly cookie (not localStorage)
- Refresh token rotation (if implemented)
- Session timeout: user logged out after 24 hours of inactivity
- Concurrent session control: optional, can limit to 3 simultaneous sessions

#### 2.3 Rate Limiting
- 100 requests per 15 minutes per IP for general endpoints
- 5 attempts per 15 minutes for login endpoint
- Captcha/bot protection optional for future implementation
- Fail2ban-like blocking for repeated failed attempts

### 3. Session & Data Protection
#### 3.1 Data Minimization
- Collect only necessary data: name, email, password for auth
- No credit card numbers or CVV (out of scope for MVP)
- No social security numbers or other PII beyond name and email
- Optional: user can opt-in to receive marketing emails

#### 3.2 Data Protection
- All data encrypted at rest (PostgreSQL pgcrypto or application-level encryption)
- No sensitive data in URLs (use POST, not GET for sensitive data)
- No password display in browser console or error pages
- Logs redacted: no passwords, no credit card numbers, no PII

#### 3.3 Data Deletion & Export
- User can request data export via email
- User can request account deletion
- Deleted data purged within 30 days
- Audit log of all data access and modifications

### 4. File Security (Art III.7)
#### 4.1 File Upload (if implemented)
- Validate file type: only allowed MIME types
- Validate file size: maximum 5MB (configurable)
- Store outside web root: `./uploads/` not served by web server
- Serve via CDN or signed URLs: `cdn.example.com/products/123/photo.jpg`
- Rename uploaded files: UUID-based names to prevent path traversal
- Scan for viruses/malware (ClamAV optional)

#### 4.2 Existing File Structure
- No upload functionality in MVP (out of scope)
- Static assets served from `public/` directory
- Images served from CDN with cache-control headers
- No user-uploaded files in MVP

### 5. HTTP Security Headers
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

### 5. Express Security Headers Middleware
```javascript
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
```

### 5. Error Handling & Error Messages
- No sensitive information in error messages
- No stack traces shown to users (development only)
- Generic error messages for users: "An error occurred, please try again"
- Detailed errors logged to server console with stack trace
- 404 page: custom not-found page, no sensitive info revealed
- 500 page: generic error, no sensitive info revealed

### 6. Logging & Monitoring
- Structured logging: JSON format with timestamp, level, message, correlation ID
- No sensitive data in logs (passwords, PII, credit cards)
- Log levels: error, warn, info, http, debug
- Correlation ID per request for traceability
- Log retention: 30 days, then purged
- Alerting on suspicious activity: multiple failed logins, unusual traffic patterns

### 7. Penetration Testing
- Regular security assessments (quarterly)
- OWASP Top 10 penetration testing
- Dependency vulnerability scanning (`npm audit`)
- No hardcoded secrets in codebase (enforced via .env and gitignore)
- Dependency version updates (security patches)

### 7. Compliance Artikli (constitution Art III)
- [x] Input validation on server side
- [x] Output escaping/XSS prevention
- [x] No storage of raw card numbers or CVV
- [x] No secrets in repo, logs, or client bundles
- [x] Collect minimum necessary data
- [x] Mask PII in logs
- [x] Support account deletion and data export
- [x] Rate limiting on signup, login, reviews, checkout
- [x] File upload validation (out of scope for MVP)
- [x] Serve files outside web root (out of scope for MVP)