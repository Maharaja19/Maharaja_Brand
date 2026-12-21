# Maharaja Brands 2.0 — Test & Verification Report

**Last Verified Run:** 2026-12-21 (Phase 1, Batch 3)
**Authoritative Requirements:** [SRS.md §12–13](../requirements/SRS.md)

---

## 1. Verified Checks (2026-12-21 — Post-Batch 3)

| Workspace / Check | Command Executed | Result | Observed Evidence |
|-------------------|------------------|--------|-------------------|
| `git diff --check` | `git diff --check` | **PASSED** | Exited with code `0`. |
| `server/` TypeCheck | `npx --workspace=server tsc --noEmit` | **PASSED** | Exited with code `0`. |
| `server/` Build | `npm run build --workspace=server` | **PASSED** | Exited with code `0` (`tsc`). |
| `server/src/test/orders.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (17/17)** | `5.97s` |
| `server/src/test/batch1.regression.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (8/8)** | Real MongoDB transactions verified. |
| `server/src/test/batch2.auth.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (7/7)** | Customer & admin token revocation verified. |
| `server/src/test/batch3.products-inventory.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (5/5)** | `1.88s` (public field stripping, wholesale packaging single/mixed/invalid, end-to-end checkout→reserve→deduct→release using weight not packet count, spoof rejection, stock sync, Cloudinary status). |
| `server/src/test/auth.test.ts` | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (12/12)** | `1.58s` |
| **Combined 7-suite run (ALL server tests)** | `vitest run` (`MongoMemoryReplSet`, local `mongod.exe`) | **PASSED (78/78)** | `Test Files 7 passed (7) | Tests 78 passed (78) | Duration 48.47s`. |
| `products.test.ts` | `vitest run` | **PASSED (12/12)** | `errorHandler` mounted; safe relative image paths (`/path` without `//` or `..`) supported alongside `http(s)` URLs. |
| `cart.test.ts` | `vitest run` | **PASSED (17/17)** | `errorHandler` mounted; assertions aligned to `VALIDATION_ERROR`; `addToCart` `itemCount` fixed to sum quantities; populated `productId._id` handled. |
| Live SMS / OTP Delivery | — | **BLOCKED (No Provider)** | Returns `503 SMS_NOT_CONFIGURED` until SMS/DLT credentials configured. |
| Live Cloudinary Image Upload | — | **BLOCKED (No Route/Verification)** | Status endpoint reports config boolean; multipart upload endpoint not yet mounted/verified. |
