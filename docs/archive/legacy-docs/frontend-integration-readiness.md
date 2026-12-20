> **Synchronization Notice (2026-12-20):** Pre-approval document. Authoritative requirements are defined in [BRD.md](./requirements/BRD.md) and [SRS.md](./requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Implementation and readiness claims below are **unverified / outdated** and tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](./documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# Maharaja Brands 2.0 â€” Frontend Integration Readiness

**Assessment Date:** December 2026  
**Backend Version:** 2.0.0  
**Status:** âœ… Ready for Integration

---

## Executive Summary

The backend API is functionally complete and ready for integration with React customer storefront and React admin portal. All critical business workflows are implemented, tested, and documented.

| Area | Readiness | Notes |
|------|-----------|-------|
| Authentication | âœ… Ready | OTP + JWT, admin login |
| Product Catalog | âœ… Ready | Search, filter, variants |
| Cart & Checkout | âœ… Ready | Full lifecycle, Razorpay |
| Order Management | âœ… Ready | Strict verification workflow |
| Admin Portal APIs | âœ… Ready | RBAC, order/inventory management |
| Settings | âœ… Ready | Public + admin endpoints |
| AI Assistant | âœ… Ready | Chat + recommendations |
| Real-time Updates | âŒ Not Implemented | WebSocket/SSE needed |

---

## API Contract Stability

### Stable Endpoints (v1)
All endpoints in `/api` are considered stable. Breaking changes will require `/api/v2`.

### Response Format Consistency
```typescript
// All responses follow this pattern
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string>;
  };
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

### TypeScript Types Available
```bash
npm install @maharaja-brands/shared
```

Key exports:
- `Product`, `ProductVariant`, `ProductImage`
- `Order`, `OrderItem`, `OrderStatus`, `PaymentStatus`
- `Cart`, `CartItem`
- `User`, `Address`
- `AdminUser`, `Permission`
- `Money`, `Language`, `Currency`
- `ShopSettings`, `DeliverySettings`, `PickupSettings`
- `Offer`, `Coupon`
- `Notification`, `Review`
- `AIChatMessage`, `AIChatSession`

---

## Integration Checklist

### Customer Storefront

#### Authentication
- [ ] Phone input with validation (`/api/auth/send-otp`)
- [ ] OTP verification screen (`/api/auth/verify-otp`)
- [ ] Token storage (HttpOnly cookies preferred)
- [ ] Auto-refresh on 401 (`/api/auth/refresh`)
- [ ] Logout (`/api/auth/logout`)
- [ ] Profile management (`/api/auth/me`, `/api/auth/profile`)

#### Product Discovery
- [ ] Product listing with pagination (`/api/products`)
- [ ] Category sidebar (`/api/products/categories`)
- [ ] Search with debounce (`/api/products?query=`)
- [ ] Featured products (`/api/products/featured`)
- [ ] Product detail page (`/api/products/:id`)
- [ ] Variant selection (size, price, stock)

#### Cart
- [ ] Persistent cart (localStorage + sync)
- [ ] Add to cart (`POST /api/cart`)
- [ ] Quantity update (`PUT /api/cart/:itemId`)
- [ ] Item removal (`DELETE /api/cart/:itemId`)
- [ ] Cart summary (subtotal, item count)

#### Checkout
- [ ] Delivery address form (with GPS)
- [ ] Pickup option
- [ ] Payment method selection
- [ ] Razorpay order creation (`/api/orders/razorpay/create`)
- [ ] Razorpay checkout integration
- [ ] Payment verification (`/api/orders/razorpay/verify`)
- [ ] Order placement (`POST /api/orders`)
- [ ] Order confirmation page

#### Orders
- [ ] Order history (`/api/orders`)
- [ ] Order detail with timeline (`/api/orders/:id`)
- [ ] Order cancellation (`DELETE /api/orders/:id`)
- [ ] Order tracking (polling or WebSocket)

#### AI Assistant
- [ ] Chat interface (`/api/ai`)
- [ ] Session persistence
- [ ] Product recommendations (`/api/ai/recommendations`)

#### Settings
- [ ] Public settings load on app init (`/api/settings/public`)
- [ ] Maintenance mode handling

---

### Admin Portal

#### Authentication
- [ ] Admin login (`/api/auth/admin/login`)
- [ ] Token refresh
- [ ] Session management

#### Dashboard
- [ ] Order stats (`/api/orders/admin/stats`)
- [ ] Low stock alerts (`/api/inventory/low-stock`)

#### Order Management
- [ ] Order list with filters (`/api/orders/admin`)
- [ ] Order detail (`/api/orders/admin/:id`)
- [ ] 3-step verification workflow:
  - [ ] Payment verification (`POST /api/orders/admin/:id/verify` - `verify-payment`)
  - [ ] Customer contact (`contact-customer`)
  - [ ] Address verification (`verify-address`)
  - [ ] Order confirmation (`confirm`)
- [ ] Status pipeline (`PATCH /api/orders/admin/:id/status`)
- [ ] Order cancellation (`DELETE /api/orders/admin/:id`)

#### Product Management
- [ ] Product list (`/api/products`)
- [ ] Create product (`POST /api/products`)
- [ ] Edit product (`PUT /api/products/:id`)
- [ ] Toggle status (`PATCH /api/products/:id/toggle`)
- [ ] Delete product (`DELETE /api/products/:id`)
- [ ] Image upload (Cloudinary)

#### Inventory
- [ ] Stock levels (`/api/inventory`)
- [ ] Stock adjustments (`POST /api/inventory/adjust`)
- [ ] Stock movements (`/api/inventory/:productId/:variantId/movements`)

#### User Management
- [ ] Admin list (`/api/admin/users`)
- [ ] Create admin (`POST /api/admin/users`)
- [ ] Edit admin (`PUT /api/admin/users/:id`)
- [ ] Reset password (`POST /api/admin/users/:id/reset-password`)

#### Settings
- [ ] Full settings (`/api/settings`)
- [ ] Delivery config (`PUT /api/settings/delivery`)
- [ ] Pickup config (`PUT /api/settings/pickup`)
- [ ] Maintenance toggle (`POST /api/settings/maintenance`)

#### Notifications
- [ ] Broadcast notifications (`POST /api/notifications/admin/broadcast`)

---

## Data Flow Examples

### Customer Places COD Order
```
1. GET /api/products â†’ select product + variant
2. POST /api/cart â†’ add to cart
3. GET /api/cart â†’ review cart
4. POST /api/orders (paymentMethod: 'cod') â†’ place order
5. GET /api/orders/:id â†’ show confirmation
```

### Customer Places UPI Order
```
1. GET /api/products â†’ select product + variant
2. POST /api/cart â†’ add to cart
3. GET /api/cart â†’ review cart
4. POST /api/orders/razorpay/create â†’ create Razorpay order
5. Open Razorpay checkout (client-side)
6. POST /api/orders/razorpay/verify â†’ verify payment
7. POST /api/orders (paymentMethod: 'upi', razorpayOrderId) â†’ place order
8. GET /api/orders/:id â†’ show confirmation
```

### Admin Confirms Order
```
1. GET /api/orders/admin â†’ list orders
2. GET /api/orders/admin/:id â†’ view details
3. POST /api/orders/admin/:id/verify (verify-payment)
4. POST /api/orders/admin/:id/verify (contact-customer)
5. POST /api/orders/admin/:id/verify (verify-address)
6. POST /api/orders/admin/:id/verify (confirm)
7. PATCH /api/orders/admin/:id/status (dispatched â†’ out_for_delivery â†’ delivered)
```

---

## Error Handling Patterns

### Client-Side Error Handling
```typescript
async function apiCall<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  
  const data = await res.json();
  
  if (!data.success) {
    throw new ApiError(data.error.code, data.error.message, data.error.details);
  }
  
  return data.data;
}

class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, string>
  ) {
    super(message);
  }
}
```

### Error Code Mapping

| Code | User Message | Action |
|------|--------------|--------|
| `VALIDATION_ERROR` | "Please check your input" | Show field errors |
| `UNAUTHORIZED` | "Please log in" | Redirect to login |
| `FORBIDDEN` | "You don't have permission" | Show error |
| `NOT_FOUND` | "Item not found" | Redirect to list |
| `INVALID_OTP` | "Incorrect OTP" | Retry OTP |
| `OUT_OF_STOCK` | "Not enough stock" | Update cart |
| `INVALID_STATUS` | "Cannot perform this action" | Show error |
| `RATE_LIMITED` | "Too many requests" | Wait and retry |

---

## Real-Time Requirements (Future)

Currently **not implemented**. For production, consider:

| Feature | Technology | Endpoints Needed |
|---------|------------|------------------|
| Order status updates | WebSocket / SSE | `/api/ws/orders` |
| Cart sync across devices | WebSocket | `/api/ws/cart` |
| Admin notifications | WebSocket / SSE | `/api/ws/notifications` |
| Stock alerts | WebSocket | `/api/ws/inventory` |

### Recommended Implementation
```typescript
// Server: ws://localhost:4000/ws
// Client:
const ws = new WebSocket('ws://localhost:4000/ws');
ws.onmessage = (event) => {
  const { type, payload } = JSON.parse(event.data);
  switch (type) {
    case 'ORDER_STATUS_CHANGED':
      updateOrderStatus(payload.orderId, payload.status);
      break;
    case 'STOCK_CHANGED':
      updateProductStock(payload.productId, payload.stock);
      break;
  }
};
```

---

## Testing Integration

### Mock Server (Development)
```bash
# Start backend
cd server && npm run dev

# Start frontend
cd client && npm run dev
```

### Test Credentials
```
Customer: Any 10-digit phone + OTP (dev: 123456)
Admin: admin / admin123
Manager: manager / manager123
```

### Test Cards (Razorpay Test Mode)
```
Success: 4111 1111 1111 1111
Failure: 4000 0000 0000 0002
```

---

## Performance Considerations

| Endpoint | Expected Latency | Caching |
|----------|------------------|---------|
| `/api/products` | 50-100ms | 5 min (public) |
| `/api/products/:id` | 30-50ms | 5 min |
| `/api/cart` | 20-40ms | No cache |
| `/api/orders` | 50-100ms | No cache |
| `/api/settings/public` | 10-20ms | 10 min |

### Optimization Tips
1. Use `limit=20` for paginated lists
2. Prefetch featured products on app load
3. Cache public settings for 10 minutes
4. Debounce search (300ms)
5. Optimistic UI updates for cart

---

## Deployment Checklist

### Backend (Server)
- [ ] `NODE_ENV=production`
- [ ] `MONGO_URI` = production MongoDB
- [ ] `JWT_SECRET` = 32+ char random
- [ ] `JWT_REFRESH_SECRET` = 32+ char random
- [ ] `RAZORPAY_KEY_ID` = live key
- [ ] `RAZORPAY_KEY_SECRET` = live secret
- [ ] `RAZORPAY_WEBHOOK_SECRET` = live secret
- [ ] `RAZORPAY_TEST_MODE=false`
- [ ] `CLOUDINARY_*` = production credentials
- [ ] `GEMINI_API_KEY` = production key
- [ ] `CORS_ORIGIN` = production frontend URL
- [ ] TLS certificates for MongoDB
- [ ] Secret vault configured

### Frontend (Client)
- [ ] `VITE_API_URL` = production API
- [ ] `VITE_RAZORPAY_KEY_ID` = live key
- [ ] `VITE_GA_ID` = analytics
- [ ] Build: `npm run build`
- [ ] Deploy to CDN (Vercel/Netlify/CloudFront)

---

## Support Contacts

| Issue | Contact |
|-------|---------|
| API Integration | Backend Team |
| Razorpay Issues | Payments Team |
| Cloudinary Issues | Media Team |
| AI Features | ML Team |
| Security Concerns | Security Team |

---

## Conclusion

âœ… **Backend is ready for frontend integration.** All core workflows are implemented, tested, and documented. The API contract is stable and well-typed.

**Remaining work before production:**
1. WebSocket/SSE for real-time updates
2. GDPR/DPDP compliance endpoints
3. Comprehensive audit logging
4. Load testing
5. Penetration testing

**Estimated frontend integration effort:** 2-3 weeks for customer storefront, 2-3 weeks for admin portal.