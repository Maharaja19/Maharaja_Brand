# Maharaja Brands 2.0 — Security & Production Audit

**Status:** Active Remediation Tracker (Consolidated 2026-12-20)  
**Authoritative Requirements:** [SRS.md §6.1, §10, §12.4](../requirements/SRS.md)  
**Supersedes:** Legacy `docs/security-audit.md` (which contained unverified/inaccurate claims regarding cookie auth and per-endpoint rate limits) and consolidates `project-audit/09-security-and-production-audit.md`.

---

## 1. Confirmed Codebase Vulnerabilities (Open)

| Severity | Issue | Verified Location | Status (Batch 1) | Required Remediation |
|----------|-------|-------------------|------------------|----------------------|
| **Critical** | `GET /api/settings` and `PUT /api/settings` could expose `razorpay.keySecret`, `webhookSecret`, `cloudinary.apiSecret`, and `gemini.apiKey` (e.g. on `save()`/`create()` responses). | `server/src/controllers/settings.ts` | **Fixed in Code (Tests Unverified)** | `sanitizeAdminSettings()` strips all credential objects and returns safe boolean `integrations` flags only. |
| **Critical** | `createRazorpayOrderForCheckout` accepted `amount` directly from client request body instead of calculating server-side. | `server/src/controllers/orders.ts`, `validators/schemas.ts` | **Fixed in Code (Tests Unverified)** | Server recomputes total from authoritative `ProductModel` prices (`sale ?? regular`) or owned `orderId`, using integer paise. Ownership also enforced in `verifyRazorpayPayment`. |
| **High** | `env.ts` has hardcoded fallback strings for `jwtSecret` and `jwtRefreshSecret`. | `server/src/config/env.ts` | **Open** | Fail fast at startup if secrets are missing in `production` (`NFR-SEC-009`). |
| **High** | OTP uses `Math.random()`, is stored plaintext, has no attempt lockout, and no SMS provider is wired. | `server/src/controllers/auth.ts` | **Open** | Use `crypto.randomInt()`, hash OTPs, enforce attempt & resend limits, integrate SMS provider (`FR-AUTH-011`). |
| **High** | `GET /api/orders/admin` was shadowed by `GET /api/orders/:id`. | `server/src/routes/orders.ts` | **Fixed in Code (Tests Unverified)** | Registered `/admin/*` routes before dynamic `/:id` routes. |
| **Medium** | `PUT /api/auth/profile` writes `req.body` fields without Zod/express-validator validation. | `server/src/controllers/auth.ts` | Add strict Zod schema (`NFR-SEC-006`). |
| **Medium** | Global `sanitizeBody` strips `< > " ' &` on all string fields, corrupting passwords/URLs/prompts and skipping objects in arrays. | `server/src/middleware/validation.ts` | Replace global string mutation with per-route Zod validation + output encoding. |
| **Medium** | `helmet({ contentSecurityPolicy: false })` disables CSP unconditionally. | `server/src/index.ts` | Configure environment-appropriate CSP in production. |

---

## 2. Missing Production Controls (Open)

1. **Razorpay Webhook Verification (`FR-PAY-003`, `NFR-SEC-007`):** Mount `/api/orders/razorpay/webhook` with raw-body preservation for HMAC signature verification and idempotency handling.
2. **Per-Endpoint Rate Limiting (`NFR-SEC-005`):** `RATE_LIMITS` (`auth`, `search`, `payment`) exist in `shared/src/constants.ts` but are not mounted; only a single global 100 req/min limiter is active in `server/src/index.ts`.
3. **Token Revocation (`FR-AUTH-013`):** `POST /api/auth/logout` clears cookies only; JWTs remain valid until expiry.
4. **Inventory Concurrency & Transactions (`FR-INV-007`, `NFR-REL-002`):** Fix `(available - reserved) >= quantity`, `ObjectId(orderNumber)` crash, multi-item `confirmStockDeduction`, and deploy on a **MongoDB Replica Set**.
5. **Family RBAC Alignment (`FR-RBAC-001..008`):** Replace generic `manager`/`staff` permissions with Father, Brother (no user admin), and Mother (orders, status, inventory, reports only).
6. **PII Hygiene (`Report Appendix A`):** Remove hardcoded owner phone, email, and address from `shared/src/constants.ts` and `client/` pages.
7. **Audit Logging (`SRS §10`):** Add dedicated audit log records for product/price changes, manual payments, refunds, and user/permission updates.
