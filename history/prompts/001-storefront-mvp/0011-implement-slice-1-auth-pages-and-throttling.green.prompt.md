---
id: 0011
title: Implement Slice 1 auth pages and throttling
stage: green
date: 2026-12-21
surface: opencode
model: deepseek-v4.1-flash-free
feature: 001-storefront-mvp
branch: 001-storefront-mvp
user: HP
command: slice 1 implementation
labels: [slice-1, auth, jest, throttling]
links:
  spec: specs/001-storefront-mvp/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - .gitignore
  - backend/src/app.js
  - backend/src/index.js
  - backend/src/routes/auth.js
  - backend/src/models/user.js
  - backend/src/services/user_service.js
  - backend/src/middleware/login_throttle.js
  - backend/src/errors.js
  - backend/src/validators/user_validator.js
  - public/index.html
  - public/signup.html
  - public/login.html
  - public/logout.html
  - public/main.js
  - public/style.css
  - package.json
  - specs/001-storefront-mvp/tasks.md
  - tests/helpers/test_app.js
  - tests/contract/auth-signup.test.js
  - tests/contract/auth-login.test.js
  - tests/integration/login-throttling.test.js
  - tests/integration/user-journey.test.js
  - tests/integration/pages.test.js
  - tests/integration/frontend-auth.test.js
  - tests/unit/user-model.test.js
tests:
  - npm test (Jest --runInBand): 7 suites passed, 26 tests passed
---

## Prompt

Stop writing documentation. Work in small vertical slices and prove each one. No new docs files. Stack: Node/Express backend, plain HTML/CSS/JS frontend, no frameworks. Rename test files to *.test.js so Jest runs them, then show the output. Tick a task in tasks.md only when its test passes in the output shown. Make sure .env is in .gitignore and add .env.example instead. Start with Slice 1 only: Real pages for sign up / login / logout (HTML + JS calling the API), with header links on every page. Add failed-login throttling (FR-006).

## Response snapshot

Implemented Slice 1 only: fixed broken auth backend, added real signup/login/logout pages with shared header links, added server-side failed-login throttling, added and ran real *.test.js Jest tests (7 suites, 26 tests passing), reset false task ticks, and ticked only the 12 tasks proven by passing tests.

## Outcome

- ✅ Impact: Slice 1 auth pages, API flows and FR-006 throttling now work and are covered by passing Jest tests; tasks.md has 78 total, 12 done, 66 remaining.
- 🧪 Tests: npm test -> 7 suites passed, 26 tests passed.
- 📁 Files: backend auth app/routes/service/model/validator/throttle, public HTML/JS/CSS pages, Jest tests and helper, .gitignore/.env.example, tasks.md.
- 🔁 Next prompts: Slice 2 (product list/detail, sale badge, Sales & Special Offers with offer times FR-013 to FR-017).
- 🧠 Reflection: Prior ticks and docs were unverified; this slice replaced fake placeholder tests with real runnable tests.

## Evaluation notes (flywheel)

- Failure modes observed: Existing auth route referenced missing bcrypt/jwt imports and wrong Sequelize calls; jsdom v31 pulled ESM dependency incompatible with Jest 30, fixed by pinning jsdom 26.
- Graders run and results (PASS/FAIL): PASS (Jest 7/7 suites, 26/26 tests)
- Prompt variant (if applicable): null
- Next experiment (smallest change to try): Start Slice 2 only after user confirmation.
