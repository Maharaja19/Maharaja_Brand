# Maharaja Brands 2.0 — Test & Verification Report

**Last Verified Run:** 2026-12-21 (Phase 1, Batch 4)
**Authoritative Requirements:** [SRS.md §12–13](../requirements/SRS.md)

---

## 1. Verified Checks (2026-12-21 — Post-Batch 4)

| Workspace / Check | Command Executed | Result | Observed Evidence |
|-------------------|------------------|--------|-------------------|
| `git diff --check` | `git diff --check` | **PASSED** | Exited with code `0`. |
| `server/` TypeCheck | `npx --workspace=server tsc --noEmit` | **PASSED** | Exited with code `0` (after casting `deliveryType` and `sortOrder` in `controllers/orders.ts`). |
| `server/` Build | `npm run build --workspace=server` | **PASSED** | Exited with code `0` (`tsc`). |
| `server/src/test/orders.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (17/17)** | Included in 8-suite run. |
| `server/src/test/batch1.regression.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (8/8)** | Real MongoDB transactions verified. |
| `server/src/test/batch2.auth.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (7/7)** | Customer & admin token revocation verified. |
| `server/src/test/batch3.products-inventory.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (5/5)** | Wholesale packaging & stock sync verified. |
| `server/src/test/batch4.orders-operations.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (6/6)** | `WHATSAPP` source vs `createdBy`, unverified customer creation, Father/Mother/Brother RBAC + `OWNER_ONLY`, pickup confirm without `addressVerified`, item edit reservation swap (`1 kg → 1.5 kg`), manual charge, idempotent payment record, cancel, `/permissions` returns `APPROVED_ROLE_PERMISSIONS`, customer blocked from `/orders/admin`, `POST /api/orders/:id/modification-request` ownership & preservation, cart `sale` price & wholesale packaging validation. |
| `server/src/test/auth.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (12/12)** | `1.67s` |
| `server/src/test/products.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (12/12)** | Included in 8-suite run. |
| `server/src/test/cart.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (17/17)** | `2.11s` |
| **Combined 8-suite run (ALL server tests)** | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (84/84)** | `Test Files 8 passed (8) | Tests 84 passed (84) | Duration 34.05s`. |
| Live SMS / OTP Delivery | — | **BLOCKED (No Provider)** | Returns `503 SMS_NOT_CONFIGURED` until SMS/DLT credentials configured. |
| Live Cloudinary Image Upload | — | **BLOCKED (No Route/Verification)** | Status endpoint reports config boolean; multipart upload endpoint not yet mounted/verified. |
