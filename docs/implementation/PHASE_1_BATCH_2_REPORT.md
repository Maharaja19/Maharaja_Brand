# Phase 1, Batch 2 Report — Authentication & Customer Management

**Date:** 2026-12-21  
**Baseline Commit:** `ebc0ae7` (`fix: secure backend payments orders and inventory`)  
**Status:** Complete & Tested (**43/43** Batch 1+2 tests passing; TypeScript & Build passed; Live SMS/DLT provider pending credentials)

---

## 1. Summary of Changes
1. **SMS Provider Abstraction (`server/src/services/sms.ts`):**
   - Added `SmsProvider` interface, `getSmsProvider()`, `setSmsProvider()`, and `resetSmsProvider()`.
   - Default `UnconfiguredSmsProvider` throws `503 SMS_NOT_CONFIGURED` rather than faking delivery or exposing OTPs.
2. **Phone Normalization (`server/src/utils/phone.ts`):**
   - Added `normalizeIndianPhone()` handling `+91`, `91`, leading `0`, whitespace, and hyphens, enforcing canonical `^[6-9]\d{9}$`.
3. **Hardened OTP & Session Security (`models/User.ts`, `controllers/auth.ts`, `middleware/auth.ts`, `routes/auth.ts`):**
   - CSPRNG OTP (`crypto.randomInt(100000, 1000000)`).
   - HMAC-SHA256 hashed storage (`otpHash`, `select: false`) and `crypto.timingSafeEqual` verification; plaintext `otp` never returned, logged, or persisted.
   - `60s` resend cooldown (`429 OTP_COOLDOWN`), `10 min` expiry (`400 OTP_EXPIRED`), and `5`-attempt lockout (`429 OTP_MAX_ATTEMPTS`).
   - Route-level `express-rate-limit` on `/send-otp` (`10/15m`), `/verify-otp` (`20/15m`), and `/admin/login` (`10/15m`).
   - `tokenVersion` added to `UserModel`, embedded in user JWTs, checked in `authenticateUser` & `refreshToken`, and incremented on `POST /api/auth/logout` to revoke active sessions (`401 TOKEN_REVOKED`).
   - `authenticateUser` and `authenticateAdmin` now accept `Authorization: Bearer` **or** `req.cookies.accessToken`.
   - `express` v4 `asyncHandler` wrapper applied across all routes in `routes/auth.ts`.
4. **Profile Validation, Address CRUD & Staff-Assisted Customers:**
   - Added `updateProfileSchema` (Zod) for `PUT /api/auth/profile`.
   - Added `GET/POST /api/auth/addresses`, `PUT/DELETE /api/auth/addresses/:addressId`, and `PUT /api/auth/addresses/:addressId/default` with single default-address enforcement; verified existing `Order.deliveryAddress` snapshots remain untouched on edit/delete.
   - Added admin-only `GET /api/auth/customers`, `GET /api/auth/customers/:id` (`users:read`), and `POST /api/auth/customers` (`users:write`). Staff-created records normalize phone, reject duplicates (`409 CUSTOMER_EXISTS`), and remain `isVerified: false, createdByShop: true` until the customer completes OTP verification.
   - Confirmed `GET /api/orders/:id` enforces customer ownership (`403 FORBIDDEN`).
5. **Note on Google Login:**
   - Repository search confirmed **no existing Google OAuth/login implementation** exists in `server/` (only `@google/generative-ai` in `services/gemini.ts`). No Google login code was removed or altered.

---

## 2. Files Created / Modified
- **Created:**
  - `server/src/services/sms.ts`
  - `server/src/utils/phone.ts`
  - `server/src/test/batch2.auth.test.ts`
  - `docs/implementation/PHASE_1_BATCH_2_REPORT.md`
- **Modified:**
  - `server/src/models/User.ts`
  - `server/src/middleware/auth.ts`
  - `server/src/validators/schemas.ts`
  - `server/src/controllers/auth.ts`
  - `server/src/routes/auth.ts`
  - `server/src/test/auth.test.ts`
  - `docs/api/API_SPECIFICATION.md`
  - `docs/security/SECURITY_AUDIT.md`
  - `docs/testing/TEST_REPORT.md`
- **Unchanged:** `BRD.md`, `SRS.md`, `client/`, `shared/`, `admin/`.

---

## 3. Validation Results
- `npx --workspace=server tsc --noEmit` — **PASSED** (exit `0`).
- `npm run build --workspace=server` — **PASSED** (exit `0`).
- `src/test/orders.test.ts` — **PASSED (17/17)**.
- `src/test/batch1.regression.test.ts` — **PASSED (8/8)**.
- `src/test/batch2.auth.test.ts` — **PASSED (6/6)**.
- `src/test/auth.test.ts` — **PASSED (12/12)** *(after updating test `'wrong'` password to `'wrongpassword'` to satisfy `min(6)` schema)*.

---

## 4. Remaining Work & External Blockers
- **External SMS Blocker:** Select an Indian SMS/OTP provider (e.g., MSG91 / Fast2SMS / Twilio), complete DLT registration, and implement the concrete `SmsProvider` adapter before live OTP delivery can be claimed working.
- **Unverified Other Suites:** `products.test.ts` and `cart.test.ts` remain outside Batch 1/2 (missing Express 4 `asyncHandler` in those routers).
- **No commit created** — ready for your review.
