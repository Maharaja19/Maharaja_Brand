> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 07 â€” Mobile Technology Evaluation & Architecture Strategy

## 1. Evaluation Criteria
For a local grocery & spices shop in Udangudi serving everyday Android and iOS customers:
- Native app-store presence (Google Play Store & Apple App Store)
- Tamil-first typography and reliable offline/low-bandwidth resilience
- Push notifications for order verification & delivery updates
- Native checkout experience (Razorpay SDK / UPI intent apps like GPay, PhonePe, Paytm)
- Reuse of existing TypeScript domain contracts (`@maharaja-brands/shared`)
- Long-term maintainability by a lean team

---

## 2. Option Comparison

| Criterion | Option A: React Native + Expo | Option B: Progressive Web App (PWA) | Option C: Flutter |
|-----------|-------------------------------|-------------------------------------|-------------------|
| **Android & iOS Distribution** | **Native** (Play Store & App Store via EAS Build) | Browser-based; iOS PWA limitations; weak Play Store discoverability | Native (Play Store & App Store) |
| **UPI / Razorpay Checkout** | Native Razorpay RN SDK + direct UPI app intent switching | Web checkout only; weaker UPI app-switch reliability | Native Razorpay Flutter SDK |
| **Push Notifications** | **Full** (Expo Notifications + FCM/APNs) | Limited on iOS Safari; unreliable when browser closed | Full (FCM/APNs) |
| **Shared Code Reuse** | **Direct reuse** of `@maharaja-brands/shared` (TS types, constants, utils) & API patterns | Direct reuse of `client/` React code (after fixing broken files) | **None** â€” requires rewriting all types, constants, and utils in Dart |
| **Device Features** | Camera, GPS location picker, biometrics, haptic feedback, `tel:` / WhatsApp | Restricted camera/GPS permissions, no background push | Full native access |
| **Performance** | Native UI threads, smooth 60fps scrolling for product lists | Bound by mobile browser WebView/JS | Compiled native (Skia/Impeller) |
| **Maintenance & Cost** | Single TypeScript codebase across backend, admin web, and mobile | Lowest initial effort, but inferior mobile UX | Requires maintaining separate Dart + TypeScript stacks |

---

## 3. Recommendation: **Option A â€” React Native + Expo (Managed Workflow + EAS)**

**Technical Justification:**
1. **Store Presence & Trust:** Everyday grocery shoppers in Tamil Nadu expect a Play Store app icon, not a browser bookmark.
2. **UPI-First Payments:** Native UPI intent (`GPay`, `PhonePe`, `BHIM`) via Razorpay's React Native SDK has significantly higher payment completion than mobile webview flows.
3. **Push Notifications:** Critical for the shop's 3-step verification workflow (`Payment Verified`, `Out for Delivery`, `Ready for Pickup`).
4. **TypeScript Monorepo Synergy:** `@maharaja-brands/shared` already defines `Product`, `Order`, `Cart`, `User`, `PRODUCT_CATEGORIES`, `ORDER_STATUS_LABELS`, and `formatCurrency`. Expo integrates directly into npm workspaces, eliminating duplicate API contract maintenance.
5. **Why not PWA?** iOS push/install friction and poor UPI app-switch UX make PWA unsuitable as the primary customer channel.
6. **Why not Flutter?** Introducing Dart adds a second language/toolchain with zero reuse of `@maharaja-brands/shared` and no concrete advantage over Expo for a standard commerce app.

---

## 4. Target Architecture Evaluation

```text
                 MAHARAJA BRANDS
                        |
              Central Backend API (Express + TypeScript)
                        |
          MongoDB + Business Services
                        |
        â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¼â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
        |               |               |
   Customer App     Admin Portal    Future Channels
   (Expo RN)        (React Web)     (Web Storefront / WhatsApp)
```

**Can the existing backend support this architecture without major restructuring?**
**Yes â€” the architecture is sound, but requires targeted stabilization first (Phase 1):**
- The Express REST API (`/api/*`) already returns JSON envelopes (`ApiResponse<T>`) and JWT `accessToken`/`refreshToken` in response bodies (ideal for mobile `SecureStore`, since mobile does not rely on browser cookies).
- **Required backend fixes before mobile integration:**
  1. Fix `GET /api/orders/admin` route shadowing.
  2. Integrate a real SMS OTP provider (and hash/rate-limit OTPs).
  3. Add `/api/auth/addresses` CRUD endpoints.
  4. Fix `placeOrder` pricing (`sale` price, delivery fee, coupons) and multi-item `confirmStockDeduction`.
  5. Add Razorpay webhook endpoint (`/api/orders/razorpay/webhook`) with raw-body HMAC verification.
  6. Add Cloudinary image upload endpoint for Admin Portal.
  7. Add Expo/FCM push token registration + notification dispatch on order status changes.
  8. Strip secrets from `GET /api/settings/admin`.
