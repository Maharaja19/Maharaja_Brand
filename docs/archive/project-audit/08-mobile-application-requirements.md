> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 08 â€” Mobile Application Requirements & Customer Experience

**Primary Language:** Tamil (`ta`) by default, with instant English (`en`) toggle.  
**Design Principle:** Simple, high-contrast, thumb-friendly grocery shopping for everyday customers in Udangudiâ€”large product cards, clear pack sizes (`50 g`, `100 g`, `250 g`, `500 g`, `1 kg`), transparent `â‚¹` pricing, and one-tap call/WhatsApp shop support.

---

## Mobile Modules (21 Modules)

| # | Module | Purpose & Key Interactions | Screens | Backend APIs & Data | Reuse vs. Missing |
|---|--------|----------------------------|---------|---------------------|-------------------|
| 1 | **Splash & Onboarding** | Brand intro, load public settings & maintenance mode, initial `ta`/`en` pick | `SplashScreen`, `OnboardingScreen` | `GET /api/settings/public` | Reuse `DEFAULT_SHOP_SETTINGS`, `SUPPORTED_LANGUAGES`. Missing: Expo splash/onboarding UI. |
| 2 | **Login & Registration** | Passwordless 10-digit Indian mobile OTP login + optional guest browsing | `PhoneLoginScreen`, `OtpVerifyScreen` | `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`, `POST /api/auth/refresh` | Reuse `validatePhone`. Missing: SMS OTP provider, SecureStore token persistence. |
| 3 | **Home Screen** | Shop banner, quick search, category grid, featured products, active offers, "Call Shop" CTA | `HomeScreen` | `GET /api/settings/public`, `GET /api/products/featured`, `GET /api/offers`, `GET /api/products/categories` | Reuse `PRODUCT_CATEGORIES`. Missing: native home layout & pull-to-refresh. |
| 4 | **Product Categories** | Browse 10 grocery/spice categories with Tamil labels & item counts | `CategoriesScreen` | `GET /api/products/categories` | Reuse `PRODUCT_CATEGORIES` (fix corrupted `personal-care` Tamil string). |
| 5 | **Product Catalogue** | Infinite-scroll paginated product grid with quick pack-size & add-to-cart | `ProductListScreen` | `GET /api/products` | Reuse `Product`, `SearchFilters`. Missing: native FlatList + quick-add sheet. |
| 6 | **Search & Filtering** | Debounced Tamil/English search, category, price range, in-stock filter, sort | `SearchScreen`, `FilterModal` | `GET /api/products?query=...` | Reuse `debounce`, `SearchFilters`. Missing: recent searches & voice search (optional). |
| 7 | **Product Details** | Image gallery, Tamil/English description, stock badge, reviews, related items | `ProductDetailScreen` | `GET /api/products/:id`, `GET /api/reviews/product/:id` | Reuse `getStockStatus`, `formatMoney`. Missing: native detail screen. |
| 8 | **Variant & Quantity Selection** | Select pack size (`50g`, `100g`, etc.) with live price/sale & stock check | `VariantSelector` (sheet/inline) | `Product.variants[]` | Reuse `getEffectivePrice`, `isInStock`. |
| 9 | **Cart** | Persistent local guest cart + server sync on login, quantity +/- , coupon entry | `CartScreen` | `GET/POST/PUT/DELETE /api/cart` | Missing: guest cart merge endpoint, coupon apply preview. |
| 10 | **Address Management** | Add/edit/delete Udangudi addresses, pincode check, optional GPS pin | `AddressListScreen`, `AddressFormScreen` | **Missing:** `GET/POST/PUT/DELETE /api/auth/addresses` | Reuse `Address`, `validatePincode`. **Must build backend address routes.** |
| 11 | **Delivery or Pickup Selection** | Toggle Home Delivery (pincode & fee check) vs. Store Pickup (`8 AMâ€“9 PM`) | `FulfillmentStep` (in Checkout) | `ShopSettings.delivery`, `ShopSettings.pickup` | Reuse `DeliverySettings`, `PickupSettings`. Missing: backend pincode/fee enforcement. |
| 12 | **Checkout** | Order summary, item/subtotal/discount/delivery breakdown, payment method (`UPI`/`COD`) | `CheckoutScreen` | `POST /api/orders` | Missing: server-side total/discount/delivery calculation. |
| 13 | **Razorpay Payment** | Native Razorpay SDK (UPI intent: GPay/PhonePe, cards, netbanking) + signature verify | Razorpay Native Modal | `POST /api/orders/razorpay/create`, `POST /api/orders/razorpay/verify`, **new webhook** | Missing: `react-native-razorpay` integration & server amount validation. |
| 14 | **Order Confirmation** | Order number (`MB...`), summary, expected verification call notice | `OrderConfirmationScreen` | `Order` object from `POST /api/orders` | Reuse `formatDateTime`. |
| 15 | **Order History** | Past & active orders with status badges & reorder button | `OrdersScreen` | `GET /api/orders` | Reuse `ORDER_STATUS_LABELS`. Missing: one-tap reorder. |
| 16 | **Live Order Status** | Step-by-step timeline (`Payment Verified` â†’ `Contacted` â†’ `Address Verified` â†’ `Confirmed` â†’ `Delivered`) | `OrderDetailScreen` | `GET /api/orders/:id` | Reuse `OrderTimelineEvent`. Missing: push-triggered refresh / polling. |
| 17 | **Customer Profile** | Edit name, email, default language, saved addresses, logout | `ProfileScreen` | `GET /api/auth/me`, `PUT /api/auth/profile` | Missing: profile edit validation on backend. |
| 18 | **Notifications** | Push notifications + in-app notification inbox for order & promo updates | `NotificationsScreen` | `GET/PUT/DELETE /api/notifications` + **new push token endpoint** | Missing: `expo-notifications` + backend push dispatch. |
| 19 | **Customer Support** | One-tap Call Shop (`9486611573`), WhatsApp shop link, shop hours & map | `SupportScreen` / Help sheet | `GET /api/settings/public` | Reuse shop phone/address. Missing: deep links (`tel:`, `wa.me`). |
| 20 | **Language Selection** | Global Tamil (`ta`) / English (`en`) switch persisted locally & synced to profile | `LanguageToggle` (Onboarding + Profile) | `PUT /api/auth/profile` | Reuse `SUPPORTED_LANGUAGES`, `DEFAULT_LANGUAGE`. |
| 21 | **AI Shopping Assistant** | Bilingual Tamil/English chat for product queries, recipes/spices, and recommendations | `AIAssistantScreen` | `POST /api/ai`, `GET /api/ai/recommendations` | Reuse `aiService` pattern. Note: requires valid `GEMINI_API_KEY`. |
