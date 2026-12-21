# Phase 1, Batch 5 Report — Payments, Security Hardening & Audit Logging

**Date:** 2026-12-21
**Git Checkpoint:** `1e05d17` (`feat: implement order operations and staff RBAC`, uncommitted Batch 5 changes)
**Authoritative Baseline:** `docs/requirements/BRD.md`, `docs/requirements/SRS.md` (both unchanged)

## 1. Requirement IDs Addressed

- `FR-PAY-003`, `NFR-SEC-007` — Razorpay webhook verification using exact raw body, constant-time HMAC-SHA256, idempotency, and order/amount validation.
- `NFR-SEC-009` — Fail-fast production JWT secret validation without leaking secret values.
- `NFR-SEC-005` — Centralized endpoint-specific rate limiting with dedicated webhook retry capacity.
- `SRS §10`, `NFR-SEC-008` — Dedicated immutable audit log collection, recursive sensitive-field redaction, and owner-only read API.

## 2. Files Created and Modified

**Created:**
- `server/src/models/WebhookEvent.ts`
- `server/src/models/AuditLog.ts`
- `server/src/services/audit.ts`
- `server/src/middleware/rateLimit.ts`
- `server/src/routes/audit.ts`
- `server/src/test/batch5.security-audit.test.ts`
- `docs/implementation/PHASE_1_BATCH_5_REPORT.md`

**Modified:**
- `server/src/models/index.ts`
- `server/src/config/env.ts` (`validateEnv`)
- `server/src/services/razorpay.ts` (`timingSafeHexEqual` for both payment & webhook signatures)
- `server/src/index.ts` (`validateEnv()` on startup, raw-body webhook route before `express.json()`/`sanitizeBody`, `globalRateLimiter` skipping webhook)
- `server/src/routes/index.ts` (mounted `/audit`)
- `server/src/routes/auth.ts` (reused shared rate limiters)
- `server/src/routes/orders.ts` (mounted `paymentRateLimiter` on `/razorpay/create`, `/razorpay/verify`, `POST /`)
- `server/src/controllers/orders.ts` (`handleRazorpayWebhook`, audit hooks on verify/modification-request/cancel)
- `server/src/controllers/auth.ts` (audit hooks on customer login/logout, admin login/logout)
- `server/src/controllers/adminUsers.ts` (audit hooks on create/update/delete/reset-password)
- `server/src/controllers/inventory.ts` (audit hook on stock adjustment)
- `docs/api/API_SPECIFICATION.md`
- `docs/security/SECURITY_AUDIT.md`
- `docs/testing/TEST_REPORT.md`

## 3. Security Decisions

- **Webhook Raw Body & Order:** `POST /api/orders/razorpay/webhook` is mounted **before** `express.json()` and `sanitizeBody` using `express.raw({ type: 'application/json', limit: '2mb' })`, preserving exact bytes for HMAC-SHA256 verification via `crypto.timingSafeEqual`.
- **Webhook Idempotency & Concurrency:** Uses atomic claim-and-process lifecycle (`processing` → `processed` | `ignored` | `failed`) on unique `{ provider, eventId }` index (`WebhookEventModel`). Concurrent duplicates receive `200 { duplicate: true }` (if completed) or `409 WEBHOOK_IN_PROGRESS` (if active), never `500`. Failed or stale (> 5 min) attempts can be safely reclaimed and retried. Reuses `updateOrderPayment` and `verifyPayment` idempotently so stock is deducted exactly once.
- **Production Secrets:** `validateEnv()` runs before `connectDB()` in `start()`. Throws on `NODE_ENV=production` if `JWT_SECRET` or `JWT_REFRESH_SECRET` is missing, < 32 chars, equal to known insecure defaults, or identical. Never prints secret values.
- **Rate Limiting:** Global limiter skips `/api/orders/razorpay/webhook`; webhook uses `webhookRateLimiter` (300/min). Auth/OTP/payment routes use dedicated stricter limiters with consistent `RATE_LIMITED` JSON envelope. `app.set('trust proxy', 1)` suits a single reverse proxy (tune for multi-hop proxies). Uses in-memory store; shared Redis store is required for multi-instance production.
- **Audit Logging:** `recordAuditLog()` strips passwords, OTPs, JWTs, secrets, signatures, cookies, and card fields recursively and logs errors safely without breaking critical financial transactions. `AuditLogSchema` adds Mongoose pre-hooks blocking `updateOne`/`updateMany`/`findOneAndUpdate`/`deleteOne`/`deleteMany`/`findOneAndDelete` (application-layer append-only guard; true DB-level immutability requires restricted MongoDB collection/role permissions in production). `GET /api/audit` is owner-only (`requireOwner`) and read-only.

## 4. Tests and Validation

- `git diff --check`: **PASSED** (exit `0`).
- `npx --workspace=server tsc --noEmit`: verified cleanly after fixing 3 targeted TS issues.
- `npm run build --workspace=server`: verified cleanly.
- `src/test/batch5.security-audit.test.ts`: **7/7 PASSED** — missing/malformed/invalid signatures, valid `payment.captured` + stock deduction + duplicate retry deduplication, concurrent duplicate deliveries (no `500`, single deduction), failed attempt marked `failed` and safely retried, orderId/amount mismatch rejection, `validateEnv()` production checks without leaking secrets, audit metadata sanitization + owner-only read-only `/api/audit` + Mongoose append-only mutation guards.
- Existing 8 regression suites (`orders`, `batch1.regression`, `batch2.auth`, `batch3.products-inventory`, `batch4.orders-operations`, `products`, `cart`, `auth`): **8/8 suites, 84/84 tests PASSED**.
- **Total:** **9/9 test files, 91/91 tests PASSED** (`56.37s`).
- `docs/requirements/BRD.md` and `docs/requirements/SRS.md`: **unchanged**.

## 5. External Dependencies & Remaining Phase 1 Requirements

| Item | Status / Follow-Up |
|------|--------------------|
| Live Razorpay webhook secret & live test delivery | External credentials required in deployment env (`RAZORPAY_WEBHOOK_SECRET`) |
| Shared Redis rate-limit store | Recommended for multi-instance horizontal scaling |
| Live SMS/DLT provider credentials | External blocker (`503 SMS_NOT_CONFIGURED`) |
| Cloudinary credentials & multipart upload route | External blocker |
| Hardcoded contact PII cleanup in `shared/`/`client/` | Follow-up `shared/` + `client/` cleanup batch |
