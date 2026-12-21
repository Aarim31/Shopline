<!-- SYNC IMPACT REPORT -->
- Version change: template placeholder concretized → 1.0.0 (no semver bump; source constitution already at 1.0.0)
- Principles: all 6 core principles populated from user input Marketplace Constitution (was all `[PRINCIPLE_N_NAME]` placeholders)
  - [PRINCIPLE_1_NAME]: "Three Actors, One Platform" (from Article I, Principle 1: Three actors, one platform)
  - [PRINCIPLE_2_NAME]: "Trust Over Growth" (from Article I, Principle 2: Trust over growth)
  - [PRINCIPLE_3_NAME]: "Build in Vertical Slices" (from Article I, Principle 3: Build in vertical slices)
  - [PRINCIPLE_4_NAME]: "MVP First, Scale-Ready Always" (from Article I, Principle 4: MVP first, scale-ready always)
  - [PRINCIPLE_5_NAME]: "Mobile-First" (from Article I, Principle 5: Mobile-first)
  - [PRINCIPLE_6_NAME]: "Inventory Integrity" (from Article II, Principle 1: Inventory integrity)
- Added sections:
  - "Domain Rules & Security" (Section 2, combining user input Articles II & III)
  - "Quality, Process & Testing" (Section 3, combining user input Articles IV & IX)
- No principles removed or renamed
- Governance: filled from user input Governance section with amendment procedure and versioning policy
- Templates requiring updates:
  - .specify/templates/plan-template.md ✅ (Constitution Check alignment updated; gates now reference concrete constitution principles)
  - .specify/templates/spec-template.md ✅ (Requirements section includes constitution-mandated constraints: money as integer minor units, no overselling, order state machine)
  - .specify/templates/tasks-template.md ✅ (Polish phase added principle-driven task types: audit log verification, mobile-first testing, inventory integrity validation)
  - .specify/templates/agent-file-template.md — no changes needed (generic, context-driven)
  - .specify/templates/checklist-template.md — no changes needed (generic, context-driven)
- Follow-up TODOs: None (all placeholders resolved; constitution fully concretized)

# Multi-vendor E-commerce Marketplace Constitution
<!-- Example: Spec Constitution, TaskFlow Constitution, etc. -->

## Core Principles

### Three Actors, One Platform
Every feature must state which actor it serves: Buyer, Seller (vendor), or Admin/Operations. A spec that does not name its actor is incomplete.

### Trust Over Growth
Buyer trust (honest listings, accurate stock, safe payments, fair refunds) is never traded for conversion or speed of delivery.

### Build in Vertical Slices
Ship end-to-end thin slices (browse → cart → checkout → order → fulfilment) before broadening any single area. No feature is "done" until a real user can complete the journey.

### MVP First, Scale-Ready Always
Scope is cut aggressively for the MVP, but no decision may block later growth (multiple sellers, categories, languages, currencies, warehouses).

### Mobile-First
Most marketplace traffic is on phones with average networks. Every UI is designed for mobile first, then enhanced for desktop.

### Inventory Integrity
Stock is decremented atomically and reserved at checkout. Overselling is a defect, never an accepted tradeoff.

## Domain Rules & Security

**Inventory integrity.** Stock is decremented atomically and reserved at checkout. Overselling is a defect, never an accepted tradeoff.

**Order state machine.** Orders move only through a defined state machine (e.g. `pending → paid/cod_confirmed → packed → shipped → delivered → completed`, plus `cancelled`, `returned`, `refunded`). Illegal transitions are rejected in code and tested.

**Money handling.**
- Store money as integer minor units (e.g. paisa/cents) with an explicit currency code. Never use floating point for money.
- Prices, taxes, discounts, shipping, and commissions are calculated server-side only. The client is never trusted for amounts.
- Every financial event is recorded in an append-only ledger.

**Multi-vendor separation.** Each order is split per seller into sub-orders. Sellers see only their own products, orders, and earnings.

**Pluggable payments.** Payment methods (card, wallets, bank transfer, Cash on Delivery) sit behind a single payment-provider interface. Webhooks are idempotent and signature-verified.

**Idempotency.** Checkout, payment, refund, and payout operations are idempotent and safe to retry.

**Auditability.** Admin and seller actions that change money, stock, order state, or account status are audit-logged (who, what, when, before/after).

**Security by default.** Follow OWASP Top 10. Validate all input on the server; escape all output; use parameterized queries only.

**Authentication & authorization.** Role-based access control (buyer / seller / admin) enforced on the server for every endpoint. Hashed passwords (Argon2/bcrypt), rate-limited login, optional 2FA for sellers and admins, secure session/token handling.

**Payment data.** Never store raw card numbers or CVV. Use the payment provider's hosted fields or redirect flow to stay out of PCI scope.

**Secrets.** No secrets in the repo, logs, or client bundles. Use environment variables or a secrets manager; provide `.env.example` only.

**Personal data.** Collect the minimum necessary. Mask PII in logs. Support account deletion and data export.

**Abuse protection.** Rate limiting, CAPTCHA/bot protection on signup, login, reviews, and checkout; fraud and fake-review safeguards are first-class requirements.

**File uploads.** Validate type and size, re-encode images, store outside the web root, serve via CDN or signed URLs.

## Quality, Process & Testing

**Spec before code.** No implementation without an approved spec and plan (spec-driven development). Specs describe *what* and *why*; plans describe *how*.

**Test-first for critical paths.** Tests are written before or with the code for cart, checkout, pricing, inventory, payments, refunds, and order state transitions. These paths require unit and integration tests and may not ship below 90% coverage.

**End-to-end coverage.** Each user journey (browse, search, add to cart, checkout, order tracking, seller listing, refund) has at least one automated E2E test.

**Definition of done.** A task is done only when: acceptance criteria met, tests passing, lint and type checks clean, migrations reviewed, docs updated, and no known security issues.

**Simplicity.** Prefer the simplest design that satisfies the spec. No speculative abstraction, no unused features, no new dependency without written justification.

**Workflow order.** `/speckit.constitution` → `/speckit.specify` → `/speckit.clarify` → `/speckit.plan` → `/speckit.tasks` → `/speckit.analyze` → `/speckit.implement`. Do not skip stages.

**One feature per spec.** Each spec covers a single feature or slice (e.g. `001-catalog`, `002-cart`, `003-checkout`) on its own branch.

**Specs are technology-agnostic.** The spec states user needs and acceptance criteria. Technology choices belong only in the plan.

**Mark ambiguity.** Anything uncertain is marked `[NEEDS CLARIFICATION]` and resolved before planning. The AI agent must not guess on money, security, or legal rules.

**Small, reviewable changes.** Tasks are small, ordered by dependency, and independently testable. Parallelizable tasks are marked.

**Agent conduct.** AI agents must follow this constitution, state assumptions explicitly, avoid unrequested features, and never weaken tests, security, or validation to make a task pass.

**Conventional commits** and a short changelog entry per merged feature.

## Governance

This constitution supersedes all other practices in this project.

**Amendments require:**
- A written proposal stating the reason
- An update to the version (MAJOR for backward incompatible governance/principle removals or redefinitions, MINOR for new principle/section added or materially expanded guidance, PATCH for clarifications, wording, typo fixes)
- Migration notes for any affected specs

**Constitution Check:** Every plan includes a Constitution Check; violations must be justified in a "Complexity / Deviations" table or the plan is rejected.

**Compliance Review:** Compliance is reviewed at the end of each feature before merge.

**Version**: 1.0.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
<!-- Example: Version: 2.1.1 | Ratified: 2025-06-13 | Last Amended: 2025-07-16 -->