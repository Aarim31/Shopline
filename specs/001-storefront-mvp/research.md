# Research: Storefront MVP NEEDS CLARIFICATION Resolution

**Created**: 2026-12-20
**Feature**: specs/001-storefront-mvp
**Status**: Phase 0 complete — all 3 NEEDS CLARIFICATION markers resolved with informed guesses

## Research Tasks & Findings

### Q1: Should sellers need admin approval before their products go live?

**Context**: FR-008 states "Sellers MUST be able to edit and remove only their own products." The feature distinguishes Buyer and Seller roles (FR-004), with no mention of admin approval flow in this version.

**Research findings**:
- **Option A (Yes, admin approval required)**: Would add an admin-mediated onboarding flow where sellers submit products for review before going live. This adds delay to seller onboarding and contradicts the "seller self-service" principle (constitution Art VIII.1: "Sellers can onboard ... without admin help").
- **Option B (No, immediate self-service)**: Sellers can add products immediately after sign-up. This aligns with constitution Art VIII.1: "Sellers can onboard (with verification), manage listings and variants, stock, pricing, orders, returns, and view earnings and payouts without admin help." The "with verification" clause could refer to email verification or basic profile completion, not admin review.
- **Option C (Verification without approval)**: Sellers go live after basic verification (email confirmed, profile complete), but can be reviewed/flagged later if issues arise. This is a middle ground.

**Informed guess**: **Option B** — No admin approval required for initial launch. Sellers self-onboard after email verification. A "review later" flagging mechanism can be added post-MVP if seller quality becomes an issue. This preserves the "seller self-service" principle and avoids blocking the MVP launch.

**Decision**: No admin approval required before products go live. Sellers self-onboard after verification (email confirmed). *Recorded in assumptions: "a user becomes a Seller by enabling seller mode (no manual approval in this version)"*.

---

### Q2: Is the hover effect meant as a pointer-following spotlight (assumed), or a glow on a fixed part of the button, such as its edge or an icon?

**Context**: FR-024: "Every button, link, card, and icon MUST provide a localized hover effect (glow or darkening that follows the pointer within the element, not filling the whole element)." FR-025: "The effect type (glow vs darken) MUST be chosen per element so contrast and readability stay acceptable." The user input describes: "hovering a button makes only a spot of it glow or darken (not the whole button)."

**Research findings**:
- **Option A (pointer-following spotlight)**: A soft glow centered on the pointer position that follows the pointer as it moves within the button. The rest of the button keeps its normal appearance. This matches the user's description "hovering a button makes only a spot of it glow or darken" and the acceptance criteria "a soft glow centered on the pointer position appears and follows the pointer."
- **Option B (fixed-part glow/darken)**: A glow or darkening on a fixed part of the button (e.g., edge, icon corner) that does not move with the pointer. This would not match the user's description of "only a spot of it glow or darken (not the whole button)" which implies movement/localization.
- **Option C (hybrid)**: Fixed glow + pointer area highlight. More complex; unnecessary for MVP.

**Informed guess**: **Option A** — pointer-following spotlight. The user's description "a polished UI where hovering a button makes only a spot of it glow or darken (not the whole button)" combined with the acceptance test "a soft glow centered on the pointer position appears and follows the pointer inside the button while the rest stays unchanged" clearly indicates a following spotlight. This is also the more common pattern in modern web UIs and aligns with FR-024's "follows the pointer within the element."

**Decision**: pointer-following spotlight. The effect is a soft glow (for primary buttons) or localized darkening (for light/secondary buttons) centered on the pointer position that follows pointer movement within the element, fading out under 300ms when pointer leaves. *Recorded in assumptions: "Glow or darken on hover, not the whole button" is interpreted as a soft spotlight that follows the pointer inside the element.*.

---

### Q3: Should guests be able to add to the cart without signing in (assumed yes)?

**Context**: FR-018 through FR-023 cover cart functionality. Edge case 6 mentions: "Given a signed-out visitor who adds items, When they later sign in, Then their cart is kept and merged with any cart saved on their account." The spec assumes guests can add to cart.

**Research findings**:
- **Option A (Yes, guests can add to cart)**: Users can add products as guests; cart persists in session/cookie; upon sign-in, guest cart merges with account cart. This is the standard e-commerce pattern and aligns with the edge case already defined. Constitution does not prohibit guest carts.
- **Option B (No, sign-in required for cart)**: Users must sign in before adding to cart. This would contradict the edge case defined in the spec and create friction for first-time shoppers.
- **Option C (Cart persistence limited)**: Guests can view products and add to cart, but cart expires after a certain time (e.g., 30 days) if not signed in.

**Informed guess**: **Option A** — Yes, guests can add to cart. This is the standard e-commerce pattern, aligns with the edge case already defined in the spec ("signed-out visitor who adds items"), and does not violate any constitution principles. Guest cart persistence via session/cookie; merges with account cart upon sign-in.

**Decision**: Yes, guests can add to cart without signing in. Guest cart persists in session and merges with account cart upon sign-in. *Recorded in assumptions*.

---

## Summary of Resolved Clarifications

| Question | Decision | Impact on Spec |
|----------|----------|----------------|
| Q1: Admin approval for sellers? | No admin approval required; sellers self-onboard after verification | Assumptions: "a user becomes a Seller by enabling seller mode (no manual approval in this version)" |
| Q2: Hover effect type? | pointer-following spotlight (glow/darken follows pointer within element) | Assumptions: "Glow or darken on hover, not the whole button" interpreted as soft spotlight following pointer |
| Q3: Guests can add to cart? | Yes, guests can add; cart merges upon sign-in | Assumptions covered; edge case 6 already defined in spec |

**All 3 [NEEDS CLARIFICATION] markers resolved with informed guesses. No further clarification needed at this time. Research complete for Phase 0.**

## Research Methodology

- Decisions prioritized by impact: scope > security/privacy > user experience > technical details
- Each decision aligned with constitution principles where applicable
- Informed guesses documented in feature spec Assumptions section
- Each decision has a documented "Informed guess" rationale for future reference