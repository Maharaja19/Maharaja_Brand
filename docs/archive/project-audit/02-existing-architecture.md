> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 02 â€” Existing Architecture

## 1. Monorepo & Workspace Structure
Root `package.json` (`maharaja-brands-2.0`, v2.0.0) uses npm workspaces (`Node >= 20.0.0`):
- `workspaces`: `["client", "server", "shared"]`
- `admin/` is **not** registered in `workspaces` and contains no `package.json` or source files.
- Root scripts:
  - `dev`: `concurrently "npm run dev:server" "npm run dev:client"`
  - `build`: `npm run build --workspaces`
  - `start`: `npm run start --workspace=server`
  - `lint`, `test`: run across `--workspaces`

---

## 2. Technology Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Runtime | Node.js | `>=20.0.0` |
| Language | TypeScript | `^5.4.0` |
| Backend Framework | Express | `^4.19.2` |
| Database / ODM | MongoDB + Mongoose | `^8.3.0` |
| Validation | Zod + express-validator | `^3.22.4` / `^7.0.1` |
| Auth | jsonwebtoken + bcryptjs | `^9.0.2` / `^2.4.3` |
| Payments | Razorpay SDK | `^2.9.4` |
| Media | Cloudinary SDK | `^2.1.0` |
| AI | `@google/generative-ai` (`gemini-1.5-flash`) | `^0.11.0` |
| Testing (Server) | Vitest + Supertest + mongodb-memory-server | `^1.4.0` / `^7.3.2` / `^12.0.0` |
| Customer Web | React + Vite + Tailwind CSS + React Router + Zustand + Axios | `^18.3.0` / `^5.2.0` / `^3.4.3` / `^6.23.0` / `^4.5.0` / `^1.7.0` |

---

## 3. Shared Package (`@maharaja-brands/shared`)
Location: `shared/src/`
- `types.ts`: Domain interfaces (`Product`, `ProductVariant`, `Order`, `OrderStatus`, `Cart`, `User`, `AdminUser`, `Permission`, `ShopSettings`, `Offer`, `Coupon`, `Notification`, `Review`, `AIChatSession`, `ApiResponse`, `PaginatedResponse`).
- `constants.ts`:
  - `SUPPORTED_LANGUAGES` (`['ta', 'en']`), `DEFAULT_LANGUAGE` (`'ta'`)
  - `PRODUCT_CATEGORIES` (10 categories with `ta`/`en` labels)
  - `ORDER_STATUSES` (15 statuses) and `ORDER_STATUS_LABELS`
  - `ADMIN_ROLES` (`super-admin`, `admin`, `manager`, `staff`) and `ROLE_PERMISSIONS` (20 granular permissions)
  - `DEFAULT_SHOP_SETTINGS` and `DEFAULT_PRODUCTS` (6 seeded grocery/spice items)
  - `RATE_LIMITS` and `CACHE_TTL` (defined as constants, not wired in `server/`)
- `utils.ts`: Currency formatting (`Intl.NumberFormat`), SKU/order number generation, phone/pincode/email validation, `canTransitionOrderStatus`, date formatting, `timeAgo`.

**Build status:** `npm run build --workspace=shared` compiles cleanly with 0 errors.

**Reuse value for Mobile App:** High. `types.ts`, `constants.ts`, `utils.ts`, and `ApiResponse` contracts can be directly imported by a React Native + Expo TypeScript app (via workspace or package reference), ensuring 100% type parity across backend, admin web, and mobile.

---

## 4. Architectural Observations
1. **No Real-Time Transport:** No WebSocket/SSE/push notification delivery exists. Order status updates require polling or push notifications (FCM/Expo Push) for mobile.
2. **Database Session Coupling:** `server/src/services/inventory.ts` uses `StockLevelModel.db.startSession()` and `session.withTransaction(...)`. MongoDB transactions require a **replica set** (e.g., MongoDB Atlas or local replica set); a standalone local `mongod` will fail on `withTransaction`.
3. **Dual Stock Source of Truth:** Stock is stored both on `ProductModel.variants[].stock` and in `StockLevelModel` (`available`, `reserved`, `total`). Controllers and services read/write these inconsistently.
4. **Global Body Sanitizer:** `server/src/index.ts` mounts `sanitizeBody` globally before routes, stripping `< > " ' &` from all string fields in `req.body` (including passwords, URLs, and chat prompts).
