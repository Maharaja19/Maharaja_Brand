> **Synchronization Notice (2026-12-20):** Pre-approval document. Authoritative requirements are defined in [BRD.md](./requirements/BRD.md) and [SRS.md](./requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Implementation and readiness claims below are **unverified / outdated** and tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](./documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# Maharaja Brands 2.0 â€” API Inventory

**Base Path:** `/api`  
**Authentication:** JWT Bearer tokens (access/refresh) in cookies or Authorization header  
**Content-Type:** `application/json`  
**Languages:** `ta` (default), `en`  
**Currency:** `INR`

---

## 1. Authentication (`/api/auth`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| POST | `/send-otp` | Public | â€” | Send OTP to phone (6-digit) |
| POST | `/verify-otp` | Public | â€” | Verify OTP, return access/refresh tokens |
| POST | `/admin/login` | Public | â€” | Admin username/password login |
| POST | `/refresh` | Public | â€” | Refresh access token using refresh token |
| GET | `/me` | User | â€” | Get current user profile |
| PUT | `/profile` | User | â€” | Update profile (name, email, language) |
| POST | `/logout` | User | â€” | Clear auth cookies |

### Request/Response Schemas

**POST `/send-otp`**
```json
// Request
{ "phone": "9486611573" }

// Response (dev mode includes OTP)
{ "success": true, "data": { "message": "OTP sent successfully", "otp": "123456" } }
```

**POST `/verify-otp`**
```json
// Request
{ "phone": "9486611573", "otp": "123456" }

// Response
{ "success": true, "data": { "user": {...}, "accessToken": "...", "refreshToken": "..." } }
```

**POST `/admin/login`**
```json
// Request
{ "username": "admin", "password": "admin123" }

// Response
{ "success": true, "data": { "admin": {...}, "accessToken": "...", "refreshToken": "..." } }
```

---

## 2. Products (`/api/products`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/` | Public | â€” | List products (search, filter, paginate) |
| GET | `/featured` | Public | â€” | Get featured products |
| GET | `/categories` | Public | â€” | Get category counts |
| GET | `/:id` | Public | â€” | Get product by ID |
| POST | `/` | Admin | `products:write` | Create product |
| PUT | `/:id` | Admin | `products:write` | Update product |
| DELETE | `/:id` | Admin | `products:delete` | Delete product |
| PATCH | `/:id/toggle` | Admin | `products:write` | Toggle active status |

### Query Parameters (GET `/`)
```
query?       string  â€” text search (name, description, tags)
category?    enum    â€” spices|pulses|rice|flour|oil|snacks|beverages|personal-care|household|special
subCategory? string
minPrice?    number
maxPrice?    number
inStock?     boolean
tags?        string[]
sortBy?      name|price|newest|popular|rating
sortOrder?   asc|desc
page?        number (default: 1)
limit?       number (default: 20, max: 100)
```

### Response Schema (Product)
```json
{
  "id": "string",
  "name": { "ta": "string", "en": "string" },
  "description": { "ta": "string", "en": "string" },
  "category": "enum",
  "subCategory": "string",
  "brand": "string",
  "variants": [
    {
      "id": "string",
      "size": "string",
      "weight": "string",
      "unit": "g|kg|pcs|ml|l",
      "price": { "regular": { "amount": 0, "currency": "INR" }, "sale": {...}, "offerId": "string" },
      "sku": "string",
      "barcode": "string",
      "stock": 0,
      "lowStockThreshold": 0,
      "isActive": true
    }
  ],
  "images": [ { "id": "string", "url": "string", "alt": "string", "isPrimary": true, "sortOrder": 0 } ],
  "tags": ["string"],
  "isActive": true,
  "isFeatured": true,
  "sortOrder": 0,
  "createdAt": "ISO8601",
  "updatedAt": "ISO8601"
}
```

---

## 3. Orders (`/api/orders`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| POST | `/razorpay/create` | User | â€” | Create Razorpay order for checkout |
| POST | `/razorpay/verify` | User | â€” | Verify Razorpay payment signature |
| POST | `/` | User | â€” | Place order |
| GET | `/` | User | â€” | List my orders |
| GET | `/:id` | User | â€” | Get order details |
| DELETE | `/:id` | User | â€” | Cancel my order |
| GET | `/admin/stats` | Admin | `orders:read` | Order statistics |
| GET | `/admin` | Admin | `orders:read` | List all orders (filtered) |
| GET | `/admin/:id` | Admin | `orders:read` | Get order details |
| PATCH | `/admin/:id/status` | Admin | `orders:write` | Update order status |
| POST | `/admin/:id/verify` | Admin | `orders:verify-payment` | Verify payment/contact/address/confirm |
| DELETE | `/admin/:id` | Admin | `orders:cancel` | Cancel order |

### Order Status Flow (Strict)
```
pending â†’ payment_pending â†’ payment_verified â†’ customer_contacted â†’ address_verified â†’ confirmed
  â†’ preparing â†’ ready_for_dispatch â†’ dispatched â†’ out_for_delivery â†’ delivered â†’ completed
```
Cancellable from: `pending`, `payment_pending`, `confirmed`, `preparing`, `ready_for_dispatch`, `dispatched`

### Admin Verification Actions
```json
// POST /admin/:id/verify
{ "action": "verify-payment|contact-customer|verify-address|confirm" }
```
**Strict rule:** `confirm` only allowed after ALL THREE: `paymentVerified`, `customerContacted`, `addressVerified`

### Place Order Request
```json
{
  "items": [{ "productId": "...", "variantId": "...", "quantity": 1 }],
  "deliveryType": "delivery|pickup",
  "deliveryAddress": { ... },
  "pickupAddress": { ... },
  "deliveryInstructions": "string",
  "paymentMethod": "upi|card|netbanking|wallet|cod",
  "razorpayOrderId": "string"
}
```

---

## 4. Cart (`/api/cart`) â€” User Required

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/` | User | â€” | Get cart with product details |
| POST | `/` | User | â€” | Add item to cart |
| PUT | `/:itemId` | User | â€” | Update quantity (0 = remove) |
| DELETE | `/:itemId` | User | â€” | Remove item |
| DELETE | `/` | User | â€” | Clear cart |

### Add to Cart Request
```json
{ "productId": "...", "variantId": "...", "quantity": 1 }
```

### Cart Response
```json
{
  "items": [
    {
      "_id": "...",
      "productId": "...",
      "variantId": "...",
      "quantity": 1,
      "addedAt": "ISO8601",
      "productName": { "ta": "...", "en": "..." },
      "variantSize": "...",
      "variantSku": "...",
      "unitPrice": { "amount": 0, "currency": "INR" },
      "image": "...",
      "availableStock": 100
    }
  ],
  "subtotal": { "amount": 100, "currency": "INR" },
  "itemCount": 1
}
```

---

## 5. Settings (`/api/settings`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/public` | Public | â€” | Public shop settings |
| GET | `/` | Admin | `settings:read` | Full settings |
| PUT | `/` | Admin | `settings:write` | Update all settings |
| PUT | `/delivery` | Admin | `settings:write` | Update delivery config |
| PUT | `/pickup` | Admin | `settings:write` | Update pickup config |
| POST | `/maintenance` | Admin | `settings:write` | Toggle maintenance mode |

### Public Settings Response
```json
{
  "name": { "ta": "...", "en": "..." },
  "tagline": { "ta": "...", "en": "..." },
  "owner": "string",
  "phone": "string",
  "email": "string",
  "address": { ... },
  "logo": "url",
  "primaryColor": "#7a122e",
  "secondaryColor": "#054e45",
  "currency": "INR",
  "language": "ta",
  "timezone": "Asia/Kolkata",
  "delivery": { "enabled": true, "charge": {...}, "minimumOrder": {...}, "freeDeliveryAbove": {...}, "estimatedDays": 1 },
  "pickup": { "enabled": true, "address": {...}, "instructions": {...}, "hours": {...} },
  "maintenanceMode": false,
  "maintenanceMessage": { "ta": "...", "en": "..." }
}
```

---

## 6. Admin Users (`/api/admin/users`) â€” Admin Required

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/` | Admin | `users:read` | List admins |
| GET | `/permissions` | Admin | `users:read` | Get permission matrix |
| GET | `/:id` | Admin | `users:read` | Get admin by ID |
| POST | `/` | Admin | `users:write` | Create admin |
| PUT | `/:id` | Admin | `users:write` | Update admin |
| DELETE | `/:id` | Admin | `users:write` | Delete admin |
| POST | `/:id/reset-password` | Admin | `users:write` | Reset password |

### Roles & Permissions
- **super-admin**: All permissions
- **admin**: All except `reports:read`, `analytics:read`
- **manager**: Products/Orders/Inventory/Users read-write, limited admin
- **staff**: Products/Orders read, contact customer, verify address, dispatch, deliver

---

## 7. AI Chat (`/api/ai`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/status` | Public | â€” | Check AI availability |
| POST | `/` | Optional | â€” | Chat with AI assistant |
| GET | `/sessions` | User | â€” | List chat sessions |
| GET | `/sessions/:sessionId` | User | â€” | Get session messages |
| DELETE | `/sessions/:sessionId` | User | â€” | Delete session |
| GET | `/recommendations` | Optional | â€” | Get product recommendations |

### Chat Request
```json
{ "message": "string", "language": "ta|en", "sessionId": "optional" }
```

---

## 8. Offers & Coupons (`/api/offers`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/` | Public | â€” | Active offers |
| GET | `/coupons` | Public | â€” | Active coupons |
| POST | `/coupons/validate` | User | â€” | Validate coupon |
| GET | `/admin` | Admin | `products:read` | List all offers |
| POST | `/admin` | Admin | `products:write` | Create offer |
| PUT | `/admin/:id` | Admin | `products:write` | Update offer |
| DELETE | `/admin/:id` | Admin | `products:delete` | Delete offer |
| GET | `/admin/coupons` | Admin | `products:read` | List coupons |
| POST | `/admin/coupons` | Admin | `products:write` | Create coupon |
| PUT | `/admin/coupons/:id` | Admin | `products:write` | Update coupon |
| DELETE | `/admin/coupons/:id` | Admin | `products:delete` | Delete coupon |

### Offer Types
- `percentage`: % discount
- `fixed`: â‚¹ amount off
- `bogo`: Buy one get one
- `bundle`: Bundle pricing

### Validate Coupon Request
```json
{ "code": "SAVE10", "cartTotal": 500, "productIds": ["..."] }
```

---

## 9. Notifications (`/api/notifications`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/` | User | â€” | List notifications |
| PUT | `/:id/read` | User | â€” | Mark as read |
| PUT | `/read-all` | User | â€” | Mark all as read |
| DELETE | `/:id` | User | â€” | Delete notification |
| POST | `/admin/create` | Admin | `users:write` | Create notification |
| POST | `/admin/broadcast` | Admin | `users:write` | Broadcast to users |

### Notification Types
`order`, `payment`, `delivery`, `promo`, `system`

---

## 10. Inventory (`/api/inventory`) â€” Admin Required

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/` | Admin | `inventory:read` | List stock levels |
| GET | `/low-stock` | Admin | `inventory:read` | Low stock variants |
| GET | `/sync` | Admin | `inventory:write` | Sync from product variants |
| GET | `/:productId/:variantId` | Admin | `inventory:read` | Stock level detail |
| GET | `/:productId/:variantId/movements` | Admin | `inventory:read` | Stock movements |
| POST | `/adjust` | Admin | `inventory:write` | Adjust stock |

### Adjust Stock Request
```json
{
  "productId": "...",
  "variantId": "...",
  "quantity": 10,
  "type": "in|out|adjustment|return|waste",
  "reason": "string",
  "referenceType": "order|purchase|adjustment|return",
  "referenceId": "...",
  "batchNumber": "string",
  "expiryDate": "ISO8601"
}
```

---

## 11. Reviews (`/api/reviews`)

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| GET | `/product/:productId` | Public | â€” | Product reviews |
| POST | `/` | User | â€” | Create review |
| PUT | `/:id` | User | â€” | Update review |
| DELETE | `/:id` | User | â€” | Delete review |
| GET | `/admin` | Admin | `products:read` | All reviews |
| PATCH | `/admin/:id/approve` | Admin | `products:write` | Approve review |
| PATCH | `/admin/:id/reject` | Admin | `products:write` | Reject review |

### Create Review Request
```json
{
  "productId": "...",
  "orderId": "...",
  "rating": 5,
  "title": { "ta": "...", "en": "..." },
  "comment": { "ta": "...", "en": "..." },
  "images": ["url"]
}
```

---

## Standard Response Format

### Success
```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|INTERNAL_ERROR|RATE_LIMITED",
    "message": "string",
    "details": {}
  }
}
```

### HTTP Status Codes
- 200: OK
- 201: Created
- 400: Bad Request (validation)
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict (duplicate)
- 429: Rate Limited
- 500: Internal Error

---

## Rate Limits

| Endpoint Category | Window | Max Requests |
|-------------------|--------|--------------|
| Auth | 15 min | 10 |
| API | 1 min | 100 |
| Search | 1 min | 30 |
| Payment | 1 min | 10 |

---

## CORS Origins
- Development: `http://localhost:3000`, `http://localhost:3001`
- Production: Configured via `CORS_ORIGIN` env var

---

## Webhooks

### Razorpay Webhook
- Endpoint: `POST /api/razorpay/webhook` (to be implemented)
- Events: `payment.captured`, `payment.failed`, `order.paid`, `refund.created`

---

## Development Notes

- OTP returned in response for `/send-otp` and `/verify-otp` (dev mode only)
- Default admin: `admin` / `admin123`
- Default manager: `manager` / `manager123`
- All prices in INR paise for Razorpay, converted to rupees for API
- Product images served via Cloudinary (configured via env)
- AI features require `GEMINI_API_KEY` env var