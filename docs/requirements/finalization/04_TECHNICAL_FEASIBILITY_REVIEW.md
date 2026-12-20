# 04 — Technical Feasibility Review

## 1. Compatibility of `BRD`/`SRS` with Existing Repository

| Proposed Capability | Existing Repo Compatibility | Required Changes / Effort |
|---------------------|-----------------------------|---------------------------|
| **Core Express + Mongoose + Shared TS Stack** | **Compatible** — `shared/` builds (`0` errors) and `server/` typechecks (`0` errors). | Keep stack; fix localized bugs in Phase 1. |
| **Wholesale Packaging & Loose-Weight Rules (`FR-QTY-001..011`)** | **Schema Gap** — `ProductVariant` models fixed SKUs only; `OrderItem` has no `requestedTotalWeight` or `packetBreakdown`. | Extend `Product` (`sellingMethod`, `looseUnit`, `packOptions`) and `OrderItem` + add server-side packet-sum & Option B pricing validator. |
| **4-Channel Orders & Shop-Assisted Customers (`FR-ORD-001..004`, `FR-AUTH-006..008`)** | **Schema Gap** — `OrderModel` lacks `source` (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`); `UserModel` has no `createdByShop` / claim tracking. | Add `source` enum, `createdByAdmin`, and admin customer lookup/creation + OTP claim flow. |
| **Manual Delivery Charge & Order Modification (`FR-FUL-003`, `FR-CHANGE-001..005`)** | **Partial** — `Order.deliveryCharge` exists, but `placeOrder` hardcodes `0` and no modification-request flow exists. | Add `modificationRequests[]` on `Order` + admin delivery-charge update before final customer confirmation. |
| **Atomic Inventory & Transactions (`FR-INV-001..011`)** | **Broken / Infra-Dependent** — `services/inventory.ts` uses `withTransaction` (requires Replica Set), has `(available - reserved)` bug, `ObjectId(orderNumber)` crash, and `items[0]`-only deduction. | Fix all 3 code bugs, unify `ProductVariant.stock` & `StockLevelModel`, and run MongoDB Atlas / Replica Set. |
| **Razorpay Server Verification & Webhooks (`FR-PAY-001..008`)** | **Partial** — `services/razorpay.ts` has `verifyPaymentSignature` & `verifyWebhookSignature`, but no webhook route, no `rawBody`, and `createRazorpayOrderForCheckout` trusts client `amount`. | Compute `amount` server-side from order/cart, mount `/api/orders/razorpay/webhook` with raw-body HMAC verification & idempotency key. |
| **Family RBAC (Father, Mother, Brother) (`FR-RBAC-001..008`)** | **Partial** — `requirePermission` middleware works, but `ROLE_PERMISSIONS` uses generic roles that don't match Mother's exact scope (`orders` + `inventory` only). | Update `ROLE_PERMISSIONS` / roles in `shared/src/constants.ts` to enforce exact Mother/Brother/Father boundaries. |
| **WhatsApp Business Integration (`FR-WA-001..010`)** | **Not Implemented** | **Feasibility Warning:** Consumer WhatsApp Business app does **not** provide API access. Requires Meta Cloud API or BSP (Interakt/Gupshup/AiSensy) + number migration/coexistence check. Launch with manual `WHATSAPP` intake in Admin Portal first. |
| **Customer Web (`client/`) & Admin Portal (`admin/`)** | **Broken / Missing** — `client/` fails `tsc` (`Checkout.tsx:646` + wrong `../../` imports + `useAuth`/`itemCount` bugs); `admin/` is empty. | Either repair `client/` (if Web-first per `BRD`) or build Expo mobile (if Mobile-first per `Audit`), and build `admin/` in either case. |

---

## 2. Verification & Test Environment Status
- `npm run build --workspace=shared`: **Passed** (exit `0`).
- `npx --workspace=server tsc --noEmit`: **Passed** (exit `0`).
- `npx --workspace=client tsc --noEmit`: **Failed** (exit `2` at `Checkout.tsx:646`).
- `npm run test --workspace=server`: **Unverified** — `vitest run` hung >2m23s during `mongodb-memory-server` download/startup and was cancelled. No test assertions can be claimed as passing in this environment until Vitest runs cleanly against a local/cached MongoDB or replica set.
