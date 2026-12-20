> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 10 â€” Development Roadmap (MVP-First)

## Phase 0: Project Audit & Architecture Decisions (Current Phase â€” Complete)
- **Objectives:** Audit existing repo, identify defects, select mobile stack, and lock business rules.
- **Deliverables:** `docs/project-audit/01-*.md` through `12-*.md`.
- **Acceptance Criteria:** Shop owner signs off on open business decisions (`11-blockers-and-decisions.md`).

---

## Phase 1: Backend Stabilization (Critical Foundation)
- **Objectives:** Make `server/` reliable, secure, and contract-complete for both Mobile and Admin.
- **Technical Tasks:**
  1. Fix `GET /api/orders/admin` route shadowing in `server/src/routes/orders.ts`.
  2. Fix `verifyPayment` to deduct stock for **all** `order.items`, not just `items[0]`.
  3. Fix `inventory.ts` (`(available - reserved) >= quantity`, pass `order._id` ObjectId instead of `orderNumber`, unify stock with `ProductVariant.stock`, wrap `placeOrder` in a transaction).
  4. Fix 3-step verification workflow (`staff` permissions, status transitions on `contact-customer` & `verify-address`, `pickup` skipping `addressVerified`).
  5. Fix `placeOrder` pricing (`sale` price, `ShopSettings.delivery` rules, pincode validation, coupon application) and compute Razorpay order amount server-side.
  6. Mount Razorpay webhook (`/api/orders/razorpay/webhook`) with raw-body HMAC verification.
  7. Add `/api/auth/addresses` CRUD endpoints and `PUT /api/auth/profile` Zod validation.
  8. Integrate SMS OTP provider (e.g., MSG91 / Fast2SMS / Twilio) + CSPRNG OTP + attempt limits.
  9. Strip secrets from `GET /api/settings/admin`, enforce `JWT_SECRET` in production, mount per-endpoint rate limiters, and add Cloudinary image upload route.
  10. Fix corrupted Tamil strings in `shared/src/constants.ts`.
- **Dependencies:** Business decisions from Phase 0; MongoDB Atlas (replica set) for transactions.
- **Acceptance Criteria:** All Vitest suites pass; `tsc --noEmit` passes; Postman/integration smoke test of full order + 3-step verification passes.
- **Risks:** SMS DLT registration lead time in India (1â€“2 weeks); start DLT template registration immediately.

---

## Phase 2: Customer Mobile Application Foundation (Expo + React Native)
- **Objectives:** Bootstrap `@maharaja-brands/mobile` in the monorepo.
- **Features & Tasks:**
  - Initialize Expo (TypeScript) app consuming `@maharaja-brands/shared`.
  - Configure `SecureStore` JWT persistence + Axios auto-refresh interceptor.
  - Implement Tamil (`ta`, default) / English (`en`) i18n provider.
  - Build Splash, Onboarding, Phone Login, and OTP Verification screens.
- **Dependencies:** Phase 1 SMS OTP & auth endpoints.
- **Acceptance Criteria:** Customer can log in with phone + OTP on Android/iOS emulator and switch `ta`/`en` seamlessly.

---

## Phase 3: Customer Shopping Experience
- **Objectives:** Deliver fast, simple grocery browsing and variant selection.
- **Features & Tasks:**
  - Home screen (featured products, categories, active offers, "Call Shop" CTA).
  - Category browser (10 categories) & paginated Product Catalogue.
  - Debounced Tamil/English search & filters.
  - Product Detail screen with pack-size variant selector (`50g`, `100g`, `250g`, `500g`, `1kg`), live stock badge, and reviews.
- **Dependencies:** Phase 1 product & image upload APIs.
- **Acceptance Criteria:** Customer can browse, search, select pack sizes, and view live prices/stock.

---

## Phase 4: Cart, Checkout & Razorpay Payments
- **Objectives:** Complete end-to-end order placement and payment.
- **Features & Tasks:**
  - Local guest cart with automatic server sync upon login.
  - Address management (add/edit/delete/default + Udangudi pincode check).
  - Delivery vs. Store Pickup selector (`8:00 AM â€“ 9:00 PM`).
  - Coupon code application & order summary.
  - Native Razorpay SDK checkout (UPI intent + Cards/Netbanking) + COD option.
  - Order Confirmation screen.
- **Dependencies:** Phase 1 address, pricing, and Razorpay webhook APIs; Razorpay merchant KYC.
- **Acceptance Criteria:** Successful test UPI payment and COD order both create verified orders in MongoDB and deduct/reserve stock accurately.

---

## Phase 5: Orders & Live Tracking
- **Objectives:** Give customers transparent visibility into the shop's verification and delivery steps.
- **Features & Tasks:**
  - Order History screen with reorder action.
  - Order Detail screen with bilingual step-by-step timeline (`Payment Verified` â†’ `Customer Contacted` â†’ `Address Verified` â†’ `Confirmed` â†’ `Dispatched` â†’ `Delivered`).
  - Customer order cancellation (within allowed statuses).
- **Acceptance Criteria:** Status changes made by admin reflect accurately in the customer's Order Detail timeline.

---

## Phase 6: Admin Portal & Shop Operations (`admin/`)
- **Objectives:** Give the shop owner and staff a practical web/tablet portal to run daily operations.
- **Features & Tasks:**
  - Scaffold `admin/` (React + Vite + Tailwind + `@maharaja-brands/shared`) and add to root `workspaces`.
  - Admin login & role-based UI (`super-admin`, `admin`, `manager`, `staff`).
  - Dashboard (today's orders, pending verifications, low-stock alerts).
  - Order Verification Queue (1-click `Verify Payment`, `Mark Customer Contacted`, `Verify Address`, `Confirm Order`, `Dispatch`, `Deliver`).
  - Product & Variant CRUD + Cloudinary image upload.
  - Inventory adjustments, Offers/Coupons, and Shop Settings (delivery pincodes/charges, maintenance mode).
- **Dependencies:** Phase 1 backend stabilization.
- **Acceptance Criteria:** Shop owner can onboard real products with photos and process an order from placement to delivery without touching the database.

---

## Phase 7: Notifications & Customer Support
- **Objectives:** Keep customers informed and provide effortless shop contact.
- **Features & Tasks:**
  - Register Expo Push Tokens (`POST /api/notifications/push-token`) and send push notifications on every order status transition.
  - In-app Notifications inbox.
  - Customer Support screen (one-tap Call `9486611573`, WhatsApp chat link, shop address & hours).
- **Acceptance Criteria:** Customer receives push notification when order is confirmed and out for delivery.

---

## Phase 8: AI Shopping Assistant (Post-MVP Enhancement)
- **Objectives:** Enable bilingual Tamil/English shopping help.
- **Features & Tasks:**
  - Chat UI connected to `/api/ai` + product recommendation cards with direct "Add to Cart".
  - Fix `sanitizeBody` interference on chat prompts.
- **Dependencies:** Valid `GEMINI_API_KEY` and stabilized catalogue.

---

## Phase 9: Testing, Security & Production Launch
- **Objectives:** Verify reliability, security, and app-store compliance.
- **Tasks:**
  - End-to-end tests (auth, cart, checkout, Razorpay webhook, 3-step verification).
  - Security verification (no exposed secrets, rate limits active, TLS, MongoDB Atlas backups).
  - Play Store (`.aab`) & App Store (`.ipa`) builds via EAS, privacy policy, and staged rollout in Udangudi.
- **Risks:** Play Store / App Store review timelines (allow 1â€“2 weeks buffer).
