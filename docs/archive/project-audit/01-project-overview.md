> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 01 â€” Project Overview: Maharaja Brands 2.0

## 1. Business Context
Maharaja Brands is an operating grocery and spices shop in Udangudi, Tamil Nadu:
- **Owner:** M. à®®à¯à®°à¯à®•à®²à¯†à®Ÿà¯à®šà¯à®®à®¿ (referenced in `shared/src/constants.ts`)
- **Location:** Door No: 2/49, West Street (also referenced as Middle Street in `client/src/pages/Home.tsx`), JJ Nagar, Udangudi, Tamil Nadu â€“ 628203
- **Phone:** `9486611573`
- **Email:** `n.murugakumar11573@gmail.com`
- **Primary Language:** Tamil (`ta`), with English (`en`) as secondary language.
- **Currency:** Indian Rupee (`INR`).

The goal of Maharaja Brands 2.0 is to establish a practical digital commerce platform centered on a **customer-facing Android/iOS mobile application**, backed by a central API and an operational **Admin Portal** for the shop owner and staff.

---

## 2. Repository Inventory (Actual vs. Expected)

| Area | Expected | Actual Status |
|------|----------|---------------|
| `server/` | Express + TypeScript + MongoDB backend | **Present** â€” 12 Mongoose models, 11 route groups, 11 controllers, 5 services, 4 Vitest suites. Compiles cleanly (`tsc --noEmit`). |
| `client/` | Customer-facing web application | **Present, Broken Build** â€” React + Vite + Tailwind + Zustand. Fails `tsc --noEmit` due to a JSX syntax error in `src/pages/Checkout.tsx` and broken relative imports in 9 of 10 pages. |
| `admin/` | Admin portal frontend | **Empty Directory** â€” `admin/` contains 0 files and is excluded from root `package.json` workspaces. |
| `shared/` | Shared TypeScript types, constants, utils | **Present, Compiles** â€” `@maharaja-brands/shared` builds cleanly (`tsc`). Contains types, constants, seed data, and helper functions. |
| `docs/` | Project documentation | **Present** â€” 5 markdown docs (`api-inventory.md`, `api-integration-guide.md`, `backend-test-report.md`, `frontend-integration-readiness.md`, `security-audit.md`). Several claims overstate actual implementation. |
| Root `index.html` | Legacy or standalone file | **Present** â€” 160 KB standalone `index.html` at repository root alongside `images/` (9 files). |

---

## 3. High-Level Audit Verdict

1. **Backend (`server/`):** Structurally solid domain model (products with variants, 3-step order verification, inventory movements, Razorpay service, Gemini AI service, RBAC), **but not production-ready**. Critical bugs exist in route ordering (`GET /api/orders/admin` shadowed by `GET /api/orders/:id`), multi-item stock deduction, OTP delivery (no SMS provider integrated), inventory reservation concurrency, Razorpay webhook absence, and missing customer address endpoints.
2. **Customer Web (`client/`):** Scaffolded UI pages and services exist, **but cannot compile or run** without fixing `Checkout.tsx` syntax errors, relative import paths across 9 pages, and store/API contract mismatches (`authStore`, `cartStore`, `Header`).
3. **Admin Portal (`admin/`):** **Does not exist.** All shop operations (product management, 3-step order verification, inventory, offers, settings) currently have no UI.
4. **Mobile App:** **Not started.** Recommended path is **React Native + Expo** sharing `@maharaja-brands/shared` and consuming the stabilized central Express API.

---

## 4. Documentation vs. Source Code Reality Check

| Documented Claim (`docs/`) | Actual Code Reality |
|----------------------------|---------------------|
| "Frontend Integration Readiness: Ready for Integration" | `client/` fails TypeScript compilation; `admin/` is completely empty; `authStore` calls 4 `/auth/addresses` endpoints that do not exist on the backend. |
| "Security Audit: Per-endpoint rate limits configured (Auth 10/15m, Search 30/1m, Payment 10/1m)" | Only a single global `express-rate-limit` (100 req/min) is mounted in `server/src/index.ts`. `RATE_LIMITS` in `shared/src/constants.ts` is unused. |
| "Security Audit: Both tokens in Secure, HttpOnly, SameSite=Lax cookies" | Cookies are set on login/refresh, **but** `authenticateUser` and `authenticateAdmin` only read `Authorization: Bearer <token>` headers and ignore cookies. |
| "Security Audit: CSP disabled for dev" | `contentSecurityPolicy: false` is set unconditionally in `server/src/index.ts` for all environments. |
| "Backend Test Report: 58/58 tests passing" | Requires verification in current environment (Vitest suite executed during this audit). |
