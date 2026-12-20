> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 06 â€” Business Workflow Analysis

## 1. Real Shop Context (Udangudi, Tamil Nadu)
Maharaja Brands is a local grocery and spices store serving Udangudi (`628203`) and nearby pincodes (`628201`, `628202`, `628204`, `628205`). Everyday customers prefer **Tamil** (`ta`), small pack sizes (`50 g`, `100 g`, `200 g`, `250 g`, `500 g`, `1 kg`), transparent pricing in `INR`, UPI/COD payments, and either **home delivery** or **direct shop pickup** (`8:00 AM â€“ 9:00 PM`).

---

## 2. Evaluation of Core Business Areas

| Business Area | Backend / Shared Support | Current Gaps & Missing Decisions |
|---------------|--------------------------|----------------------------------|
| **1. Product Catalogue** | `ProductModel`, `DEFAULT_PRODUCTS` (6 items) | Bilingual `ta`/`en` supported; only 6 seed items exist. Need full shop SKU onboarding & image upload endpoint. |
| **2. Categories** | 10 categories in `PRODUCT_CATEGORIES` | `personal-care` Tamil label in `shared/src/constants.ts` has corrupted characters (`à®¤à®©à®¿à®® ×™×©×¨à®µà¯...`). |
| **3. Pack Sizes & Variants** | `ProductVariant[]` (`g`, `kg`, `pcs`, `ml`, `l`) | Well modeled (`size`, `sku`, `price.regular`, `price.sale`, `stock`, `lowStockThreshold`). |
| **4. Product Pricing** | `Price { regular, sale, offerId }` | `placeOrder` and `cart` only use `price.regular` and **ignore `price.sale`**. |
| **5. Stock & Inventory** | `StockLevelModel` + `InventoryMovementModel` + `ProductVariant.stock` | Dual source of truth; reservation/deduction bugs in `services/inventory.ts` and `services/order.ts`. |
| **6. Offers & Discounts** | `OfferModel`, `CouponModel`, CRUD APIs | `placeOrder` hardcodes `discount = 0`; no coupon validation/redemption at checkout. |
| **7. Customer Registration** | Phone-based OTP (`UserModel`) | **No SMS gateway integrated**; OTP is only returned in `NODE_ENV=development` response. |
| **8. Customer Addresses** | Embedded `AddressSchema` on `UserModel` | **No API routes** to add/edit/delete/default addresses (`authStore` calls missing routes). |
| **9. Shopping Cart** | `CartModel` + `/api/cart` | Requires auth (no guest cart); `cartStore` item price shape mismatches backend response. |
| **10. Order Placement** | `POST /api/orders` | Hardcodes `discount=0`, `deliveryCharge=0`, `tax=0`; ignores `ShopSettings.delivery` rules (`freeDeliveryAbove`, `minimumOrder`, `serviceablePincodes`). |
| **11. Payment Verification** | Razorpay order/verify + admin verify | No Razorpay webhook; `createRazorpayOrderForCheckout` trusts client-supplied `amount`. |
| **12. Order Processing** | 15-status `OrderStatus` + `timeline` | `GET /api/orders/admin` is shadowed by `GET /api/orders/:id`. |
| **13. Delivery** | `DeliverySettings` in `ShopSettings` | Serviceable pincode check, cutoff time (`18:00`), and delivery charge calculation are **not enforced** in `placeOrder`. |
| **14. Customer Pickup** | `PickupSettings` in `ShopSettings` | Supported in schema, **but** 3-step verification still requires `addressVerified` even for pickup orders. |
| **15. Returns & Refunds** | `refundPayment` in `razorpay.ts`, `refunded` status | `refundPayment` is never wired to any controller/route; no return request workflow. |
| **16. Customer Support** | Shop phone (`9486611573`), `AIChat` | No in-app support ticket / WhatsApp deep-link / call-shop integration in backend. |
| **17. Shop Administration** | RBAC + Admin APIs | `admin/` frontend is **completely empty**. |

---

## 3. Evaluation of the 3-Step Order Verification Workflow

Target workflow:
`Payment verification â†’ Customer contact â†’ Address verification â†’ Order confirmation`

### How It Is Implemented Today
- **Data Model (`Order.ts`):** `verification` object tracks `paymentVerified`, `customerContacted`, `addressVerified` with timestamps and actor IDs. `timeline[]` logs each event.
- **Controller/Service (`controllers/orders.ts`, `services/order.ts`):**
  - `POST /api/orders/admin/:id/verify` accepts `action`: `verify-payment | contact-customer | verify-address | confirm`.
  - `confirmOrder` strictly checks `paymentVerified && customerContacted && addressVerified` before setting `status = 'confirmed'`.

### Defects Found in the Implementation
1. **Broken Admin Route:** `GET /api/orders/admin` is shadowed by `GET /api/orders/:id`, preventing admins from listing orders to verify.
2. **Permission Mismatch:** `routes/orders.ts` requires `orders:verify-payment` for **all** 4 actions, blocking `staff` (who have `orders:contact-customer` and `orders:verify-address` but not `orders:verify-payment`).
3. **Partial Status Updates:** `verifyPayment` sets `status: 'payment_verified'`, **but** `contactCustomer` and `verifyAddress` only update `verification.*` and `timeline[]` without updating `order.status` (`customer_contacted` / `address_verified`).
4. **No Sequence Enforcement in Service:** `contactCustomer` and `verifyAddress` do not check that the previous step was completed first (unlike `canTransitionOrderStatus` in `shared/src/utils.ts`, which is unused).
5. **Pickup Edge Case:** `confirmOrder` requires `addressVerified === true` even when `deliveryType === 'pickup'` (where no customer delivery address exists).
6. **Multi-Item Stock Bug:** `verifyPayment` only calls `confirmStockDeduction` for `order.items[0]`, leaving remaining items' stock un-deducted.
7. **COD Orders:** Cash-on-Delivery orders still require `paymentVerified` before confirmation, which conflicts with collecting payment at delivery unless `verify-payment` is treated as "COD approved".

---

## 4. Missing Business Decisions (To Confirm with Shop Owner)
- **Delivery Pricing & Minimum Order:** `DEFAULT_SHOP_SETTINGS` sets `charge: 0`, `minimumOrder: 0`, `freeDeliveryAbove: 500`. Confirm actual delivery fee below â‚¹500, minimum order value, and exact serviceable pincodes/villages around Udangudi.
- **COD Policy:** Whether COD is allowed for all orders, capped at a maximum amount, or restricted to repeat customers.
- **3-Step Verification for Pickup & COD:** Confirm whether pickup orders skip `addressVerified` and whether COD orders mark `paymentVerified` upon phone confirmation.
- **Returns & Cancellation Window:** Confirm cut-off after `confirmed`/`preparing` and refund SLA for Razorpay payments.
- **Real Product Catalogue:** Full list of SKUs, pack sizes, prices, and product photos beyond the 6 seed items.
