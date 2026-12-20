> **Synchronization Notice (2026-12-20):** Pre-approval document. Authoritative requirements are defined in [BRD.md](./requirements/BRD.md) and [SRS.md](./requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Implementation and readiness claims below are **unverified / outdated** and tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](./documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# Maharaja Brands 2.0 â€” API Integration Guide

This guide helps frontend developers integrate with the Maharaja Brands 2.0 backend API.

## Quick Start

### Base URL
```
Development: http://localhost:4000/api
Production:  https://api.maharajabrands.com/api
```

### Authentication

All protected endpoints require a Bearer token:

```javascript
// In headers
Authorization: Bearer <access_token>

// Or via cookies (HttpOnly, Secure, SameSite=Lax)
// Access token cookie: accessToken
// Refresh token cookie: refreshToken
```

### Response Format

All responses follow this structure:

```typescript
// Success
{
  success: true,
  data: T,
  meta?: { page: number; limit: number; total: number; totalPages: number }
}

// Error
{
  success: false,
  error: {
    code: string,
    message: string,
    details?: Record<string, string>
  }
}
```

### Language Support
```
Accept-Language: ta  (Tamil - default)
Accept-Language: en  (English)
```

---

## Customer Flow

### 1. Phone Authentication

```javascript
// Step 1: Send OTP
const sendOtp = async (phone: string) => {
  const res = await fetch('/api/auth/send-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
    credentials: 'include',
  });
  return res.json(); // { success, data: { message, otp } }
};

// Step 2: Verify OTP
const verifyOtp = async (phone: string, otp: string) => {
  const res = await fetch('/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, otp }),
    credentials: 'include',
  });
  return res.json(); // { success, data: { user, accessToken, refreshToken } }
};
```

### 2. Browse Products

```javascript
// List products with filters
const getProducts = async (params = {}) => {
  const searchParams = new URLSearchParams(params);
  const res = await fetch(`/api/products?${searchParams}`, {
    credentials: 'include',
  });
  return res.json();
};

// Example params
{
  category: 'spices',           // spices|pulses|rice|flour|oil|snacks|beverages|personal-care|household|special
  query: 'à®¤à¯‡à®™à¯à®•à®¾à®¯à¯',           // text search
  minPrice: 10,
  maxPrice: 500,
  inStock: true,
  sortBy: 'price',              // name|price|newest|popular|rating
  sortOrder: 'asc',             // asc|desc
  page: 1,
  limit: 20,
}

// Get featured products
const getFeatured = async () => {
  const res = await fetch('/api/products/featured', { credentials: 'include' });
  return res.json();
};

// Get product details
const getProduct = async (id: string) => {
  const res = await fetch(`/api/products/${id}`, { credentials: 'include' });
  return res.json();
};
```

### 3. Cart Management

```javascript
// Get cart
const getCart = async () => {
  const res = await fetch('/api/cart', {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${accessToken}` },
  });
  return res.json();
};

// Add to cart
const addToCart = async (productId: string, variantId: string, quantity = 1) => {
  const res = await fetch('/api/cart', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    body: JSON.stringify({ productId, variantId, quantity }),
  });
  return res.json();
};

// Update quantity
const updateCartItem = async (itemId: string, quantity: number) => {
  const res = await fetch(`/api/cart/${itemId}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    body: JSON.stringify({ quantity }),
  });
  return res.json();
};

// Remove item
const removeFromCart = async (itemId: string) => {
  const res = await fetch(`/api/cart/${itemId}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${accessToken}` },
  });
  return res.json();
};

// Clear cart
const clearCart = async () => {
  const res = await fetch('/api/cart', {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${accessToken}` },
  });
  return res.json();
};
```

### 4. Checkout & Orders

```javascript
// Create Razorpay order (for UPI/card payments)
const createRazorpayOrder = async (amount: number, receipt: string) => {
  const res = await fetch('/api/orders/razorpay/create', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    body: JSON.stringify({ amount: { amount, currency: 'INR' }, receipt }),
  });
  return res.json(); // { orderId, amount, currency, receipt }
};

// Verify Razorpay payment
const verifyRazorpayPayment = async (razorpayOrderId: string, razorpayPaymentId: string, razorpaySignature: string) => {
  const res = await fetch('/api/orders/razorpay/verify', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    body: JSON.stringify({ razorpayOrderId, razorpayPaymentId, razorpaySignature }),
  });
  return res.json();
};

// Place order
const placeOrder = async (orderData: {
  items: { productId: string; variantId: string; quantity: number }[];
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: Address;
  pickupAddress?: Address;
  deliveryInstructions?: string;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod';
  razorpayOrderId?: string;
}) => {
  const res = await fetch('/api/orders', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    body: JSON.stringify(orderData),
  });
  return res.json();
};

// Get my orders
const getMyOrders = async (page = 1, limit = 20) => {
  const res = await fetch(`/api/orders?page=${page}&limit=${limit}`, {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${accessToken}` },
  });
  return res.json();
};

// Get order details
const getOrderDetails = async (orderId: string) => {
  const res = await fetch(`/api/orders/${orderId}`, {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${accessToken}` },
  });
  return res.json();
};

// Cancel order
const cancelOrder = async (orderId: string, reason: string) => {
  const res = await fetch(`/api/orders/${orderId}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    body: JSON.stringify({ reason }),
  });
  return res.json();
};
```

### Address Format

```typescript
interface Address {
  type: 'home' | 'work' | 'other';
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string; // 6 digits
  coordinates?: { lat: number; lng: number };
}
```

---

## Admin Flow

### Admin Authentication

```javascript
const adminLogin = async (username: string, password: string) => {
  const res = await fetch('/api/auth/admin/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return res.json(); // { success, data: { admin, accessToken, refreshToken } }
};
```

### Product Management

```javascript
// Create product
const createProduct = async (productData: ProductInput) => {
  const res = await fetch('/api/products', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify(productData),
  });
  return res.json();
};

// Update product
const updateProduct = async (id: string, productData: Partial<ProductInput>) => {
  const res = await fetch(`/api/products/${id}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify(productData),
  });
  return res.json();
};

// Toggle product status
const toggleProductStatus = async (id: string) => {
  const res = await fetch(`/api/products/${id}/toggle`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  return res.json();
};

// Delete product
const deleteProduct = async (id: string) => {
  const res = await fetch(`/api/products/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  return res.json();
};
```

### Order Management

```javascript
// Get all orders with filters
const getOrders = async (filters = {}) => {
  const params = new URLSearchParams(filters);
  const res = await fetch(`/api/orders/admin?${params}`, {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  return res.json();
};

// Filters:
// status: comma-separated (pending,payment_pending,confirmed...)
// paymentStatus: comma-separated
// userId
// dateFrom: ISO8601
// dateTo: ISO8601
// page, limit

// Get order details
const getOrderDetails = async (orderId: string) => {
  const res = await fetch(`/api/orders/admin/${orderId}`, {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  return res.json();
};

// Verify order actions (payment, contact, address, confirm)
const verifyOrder = async (orderId: string, action: 'verify-payment' | 'contact-customer' | 'verify-address' | 'confirm') => {
  const res = await fetch(`/api/orders/admin/${orderId}/verify`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ action }),
  });
  return res.json();
};

// Update order status
const updateOrderStatus = async (orderId: string, status: OrderStatus, note?: string) => {
  const res = await fetch(`/api/orders/admin/${orderId}/status`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ status, note }),
  });
  return res.json();
};
```

### Settings Management

```javascript
// Get public settings (for storefront)
const getPublicSettings = async () => {
  const res = await fetch('/api/settings/public');
  return res.json();
};

// Get admin settings
const getAdminSettings = async () => {
  const res = await fetch('/api/settings', {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  return res.json();
};

// Update settings
const updateSettings = async (settingsData: SettingsInput) => {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify(settingsData),
  });
  return res.json();
};

// Toggle maintenance mode
const toggleMaintenance = async (enabled: boolean, message?: { ta: string; en: string }) => {
  const res = await fetch('/api/settings/maintenance', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ enabled, message }),
  });
  return res.json();
};
```

### Inventory Management

```javascript
// Get stock levels
const getStockLevels = async (params = {}) => {
  const searchParams = new URLSearchParams(params);
  const res = await fetch(`/api/inventory?${searchParams}`, {
    credentials: 'include',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  return res.json();
};

// Adjust stock
const adjustStock = async (data: {
  productId: string;
  variantId: string;
  quantity: number;
  type: 'in' | 'out' | 'adjustment' | 'return' | 'waste';
  reason: string;
  referenceType?: 'order' | 'purchase' | 'adjustment' | 'return';
  referenceId?: string;
  batchNumber?: string;
  expiryDate?: string;
}) => {
  const res = await fetch('/api/inventory/adjust', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify(data),
  });
  return res.json();
};
```

---

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Request validation failed |
| UNAUTHORIZED | 401 | Missing or invalid token |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| INVALID_OTP | 400 | OTP incorrect/expired |
| OUT_OF_STOCK | 400 | Insufficient inventory |
| INVALID_STATUS | 400 | Invalid status transition |
| RATE_LIMITED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |

### Error Response Example

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "phone": "Invalid phone number",
      "email": "Invalid email address"
    }
  }
}
```

---

## Rate Limits

- **Auth endpoints**: 10 requests / 15 min
- **API endpoints**: 100 requests / min
- **Search**: 30 requests / min
- **Payment**: 10 requests / min

---

## Development Notes

### Test OTP
In development mode, OTP is returned in `/send-otp` and `/verify-otp` responses:
```json
{ "success": true, "data": { "message": "OTP sent", "otp": "123456" } }
```

### Default Credentials
- Admin: `admin` / `admin123`
- Manager: `manager` / `manager123`

### CORS
Development origins: `http://localhost:3000`, `http://localhost:3001`

### File Uploads
Product images via Cloudinary. Configure:
```
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

### AI Assistant
Requires `GEMINI_API_KEY`. Check `/api/ai/status` for availability.

---

## TypeScript Types

Install shared types package:
```bash
npm install @maharaja-brands/shared
```

Key types:
```typescript
import { Product, Order, CartItem, User, Address, Money, Language } from '@maharaja-brands/shared';
```

---

## Webhooks (Production)

Configure Razorpay webhook to:
```
POST https://api.maharajabrands.com/api/razorpay/webhook
```

Events to subscribe:
- `payment.captured`
- `payment.failed`
- `order.paid`
- `refund.created`

Validate using `verifyWebhookSignature(payload, signature)` from Razorpay service.

---

## Support

For integration issues, check:
1. Response `error.code` for specific error
2. Network tab for HTTP status
3. Server logs for detailed errors
4. API inventory at `/docs/api-inventory.md`