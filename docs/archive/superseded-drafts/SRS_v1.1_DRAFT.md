# Maharaja Brands 2.0 — Software Requirements Specification (Revised Draft v1.1)

**Document ID:** MB2-SRS-001  
**Version:** 1.1 — Draft Baseline (Reconciled with Repository Audit)  
**Status:** **DRAFT — NOT APPROVED (Awaiting Business Owner & Technical Sign-Off)**  
**Base Document:** `docs/requirements/SRS.md` (v1.0, backed up at `docs/requirements/backup/SRS.v1.0.bak.md`)  
**Related:** `docs/requirements/finalization/03_REQUIREMENTS_TRACEABILITY_MATRIX.md`, `04_TECHNICAL_FEASIBILITY_REVIEW.md`

---

## Revision Summary (v1.0 → v1.1 Draft)
This draft preserves all P0/P1/P2 requirements from `SRS.md` v1.0 and adds/reconciles the following technical specifications:

1. **Exact Family RBAC Mapping (`§3.2`, `FR-RBAC-003..005`):**
   - **Father (`owner`):** Full operational and account/security permissions.
   - **Brother (`co-owner`):** Full operational permissions; security/user-admin access subject to `TBD-007`.
   - **Mother (`operations`):** Restricted to `orders:read`, `orders:write`, `inventory:read`, `inventory:write` (no product/price edits, customer record edits, payment verification, or refund approval unless `TBD-006` is approved).
2. **Wholesale Packaging & Pricing Schema (`§3.3–3.4`, `FR-PROD-005..008`, `FR-QTY-001..011`):**
   - Extend `Product` to support `sellingMethod: 'fixed-pack' | 'loose-weight' | 'both'`.
   - Server-side checkout must validate that `sum(packetSize * packetCount) === requestedTotalWeight` and compute prices using packaging-dependent Option B rules.
3. **Multi-Channel Order & Customer Linking (`§3.1, §3.7`, `FR-AUTH-006..008`, `FR-ORD-001`):**
   - Add `source: 'WEBSITE' | 'WHATSAPP' | 'PHONE_CALL' | 'WALK_IN'` to `Order`.
   - Add admin endpoints for shop-assisted customer creation (by normalized phone) and OTP-verified account claiming by the customer.
4. **Order State Machine & Verification Alignment (`§8.1`):**
   - Standardized states: `PLACED → CONFIRMED → PREPARING → READY_FOR_DELIVERY / READY_FOR_PICKUP → OUT_FOR_DELIVERY → COMPLETED` (plus `REJECTED`, `CANCELLATION_REQUESTED`, `CANCELLED`).
   - Verification flags (`paymentVerified`, `customerContacted`, `addressVerified`) must not require `addressVerified` for `PICKUP` orders.
5. **Mandatory Backend Remediation Requirements (`§3.5, §3.6, §3.10, §6.1`):**
   - Fix `GET /api/orders/admin` route shadowing in `server/src/routes/orders.ts`.
   - Implement `/api/auth/addresses` CRUD endpoints (`FR-ADDR-001..005`).
   - Implement `/api/orders/razorpay/webhook` with raw-body HMAC verification and idempotency; calculate Razorpay order `amount` strictly server-side (`FR-PAY-003, FR-PAY-008`).
   - Fix `services/inventory.ts` (`(available - reserved) >= quantity`, `ObjectId` reference fix, multi-item stock deduction) and require a **MongoDB Replica Set** for `withTransaction` (`NFR-REL-002`).
   - Strip all provider secrets (`razorpay`, `cloudinary`, `gemini`) from `GET /api/settings/admin` (`NFR-SEC-002`).
   - Add Cloudinary image upload endpoint with MIME/size validation (`§5.5`).
   - Integrate SMS OTP provider with CSPRNG OTP, expiry, and per-endpoint rate limiting (`FR-AUTH-011`, `NFR-SEC-005`).
