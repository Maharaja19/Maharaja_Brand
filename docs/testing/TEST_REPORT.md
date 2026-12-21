# Maharaja Brands 2.0 — Test & Verification Report

**Last Verified Run:** 2026-12-20 (Phase 1, Batch 1)  
**Authoritative Requirements:** [SRS.md §12–13](../requirements/SRS.md)  
**Note:** Replaces legacy `docs/backend-test-report.md` (whose "58/58 passing" claim could not be verified in this environment).

---

## 1. Verified Checks (2026-12-20 — Post-Batch 1)

| Workspace / Check | Command Executed | Result | Observed Evidence |
|-------------------|------------------|--------|-------------------|
| `shared/` Build | `npm run build --workspace=shared` | **PASSED** *(prior baseline)* | Exited with code `0` (`tsc`). |
| `server/` TypeCheck | `npx --workspace=server tsc --noEmit` | **PASSED** | Exited with code `0` after Batch 1 fixes and new regression test file. |
| `server/` Build | `npm run build --workspace=server` | **PASSED** | Exited with code `0` (`tsc`). |
| `client/` TypeCheck | `npx --workspace=client tsc --noEmit` | **FAILED** *(prior baseline, untouched)* | Exited with code `2`: parse error at `client/src/pages/Checkout.tsx(646,5)`. |
| `server/` Vitest (`products.test.ts`, `batch1.regression.test.ts`, etc.) | `npm run test --workspace=server -- src/test/products.test.ts` | **UNVERIFIED (Blocked by Environment)** | `vitest run` hung >60s during `mongodb-memory-server` binary download/startup (no cached binary) and was cancelled. |
| `admin/` Build & Tests | — | **NOT EXECUTED** | `admin/` directory is empty (0 files). |

---

## 2. Batch 1 Regression Tests Added (Awaiting Runnable Test MongoDB)
- `server/src/test/batch1.regression.test.ts`: Covers settings secret stripping, server-side Razorpay amount calculation (ignoring attacker-supplied `amount` and enforcing ownership), `GET /api/orders/admin` routing, `updateOrderStatus` persistence & invalid transition rejection, `ObjectId` rejection for `orderNumber`, `(available - reserved) >= qty` reservation, idempotent reserve/release/verify/cancel, and multi-item stock deduction.
- `server/src/test/orders.test.ts`: Updated `POST /api/orders/razorpay/create` test to send `items` instead of client-supplied `amount`.

## 3. Required Verification Before Sign-Off
1. Provide a cached `mongodb-memory-server` binary or a dedicated test-only MongoDB Replica Set URI and run `npm run test --workspace=server`.
2. Verify all MongoDB transaction rollback paths (`createOrder`, `verifyPayment`, `cancelOrder`, `reserveStock`, `releaseStock`, `confirmStockDeduction`) on a replica set.
