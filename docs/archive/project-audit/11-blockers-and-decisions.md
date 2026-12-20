> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 11 â€” Blockers, Current Status & Open Business Decisions

## 1. Evidence-Based Project Status Matrix

| Component / Module | Classification | Evidence Observed |
|--------------------|----------------|-------------------|
| **Shared Package (`shared/`)** | **Implemented and Verified** (build) | `npm run build --workspace=shared` exited `0`. Minor Tamil string typos in `constants.ts`. |
| **Backend TypeScript (`server/`)** | **Implemented and Verified** (compile) | `npx --workspace=server tsc --noEmit` exited `0`. |
| **Backend Test Suite (`server/`)** | **Blocked by Infrastructure / Unverified** | `vitest run` hung >2m23s during `mongodb-memory-server` startup/download; not completed. |
| **Backend Auth & OTP** | **Partially Implemented** | JWT works; **no SMS gateway**; **no `/auth/addresses` routes**; `updateProfile` unvalidated. |
| **Backend Orders & 3-Step Verification** | **Broken / Partially Implemented** | `GET /orders/admin` shadowed by `GET /orders/:id`; `verifyPayment` only deducts `items[0]`; `placeOrder` ignores `sale` price, coupons, and delivery rules; no Razorpay webhook. |
| **Backend Inventory** | **Broken** | `reserveStock` ignores `reserved` count; passes `orderNumber` string to `ObjectId()`; dual stock drift with `Product.variants[].stock`. |
| **Backend Settings** | **Broken (Security Defect)** | `GET /api/settings/admin` leaks Razorpay/Cloudinary/Gemini secrets. |
| **Backend Image Upload** | **Not Implemented** | `services/cloudinary.ts` exists, no route/controller/multer wired. |
| **Customer Web (`client/`)** | **Broken** | `tsc --noEmit` fails at `Checkout.tsx:646`; 9/10 pages have wrong `../../` import paths; `App.tsx` imports missing `useAuth`; `Header.tsx` reads missing `itemCount`. |
| **Admin Portal (`admin/`)** | **Not Implemented** | Directory is completely empty (0 files) and excluded from `package.json` workspaces. |
| **Mobile App** | **Not Implemented** | Not yet created (blocked on Phase 0 sign-off & Phase 1 backend fixes). |

---

## 2. Technical Blockers Before Mobile Development
1. **SMS Gateway & DLT Registration:** Indian telecom regulations require DLT-approved sender ID & OTP template before sending live SMS OTPs.
2. **MongoDB Replica Set:** `services/inventory.ts` uses `withTransaction`, which requires MongoDB Atlas or a replica-set-enabled MongoDB instance.
3. **Backend Stabilization (Phase 1):** Mobile checkout, addresses, and admin order verification cannot function until the Phase 1 API fixes are completed.

---

## 3. Business Decisions Required from Shop Owner
1. **Delivery Charges & Free Delivery Threshold:** Confirm delivery fee below â‚¹500 (currently `0` in `DEFAULT_SHOP_SETTINGS`), minimum order amount, and exact serviceable Udangudi pincodes/streets.
2. **Cash on Delivery (COD) Rules:** Confirm whether COD is enabled for all customers, capped at a max order value, and how `verify-payment` applies to COD orders.
3. **Store Pickup Verification:** Confirm whether pickup orders skip `addressVerified` in the 3-step verification workflow.
4. **Catalogue & Pricing:** Provide the real product list (beyond the 6 seed items), pack sizes, regular/sale prices, and product photos.
5. **Cancellation & Refund Policy:** Confirm when a customer can cancel (e.g., before `preparing`) and Razorpay refund turnaround expectations.
6. **Admin Portal Language:** Confirm whether the shop owner/staff prefer Tamil, English, or bilingual toggle in the Admin Portal.
