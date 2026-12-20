# MAHARAJA BRANDS 2.0
## Complete Project Definition, Requirements Baseline and Final Evaluation

**Document type:** Consolidated project report  
**Version:** 2.0  
**Prepared on:** 20 December 2026  
**Project status:** Requirements baseline proposed; business-owner sign-off and technical verification required  
**Initial release:** Responsive web platform  
**Future releases:** Android and iOS applications, advanced analytics and AI-assisted operations

---

# 1. Executive Summary

Maharaja Brands 2.0 is a unified digital commerce and shop-management platform for Maharaja Brands, a wholesale grocery and spices business operating in Udangudi, Tamil Nadu.

The project is intended to digitize the shop's daily operations and provide one central system for customer management, products, pricing, inventory, orders, payments, fulfilment and business reporting.

This is not merely an online shopping website. It is a multi-channel business operations platform. Customers may place orders through the website or WhatsApp, or make purchases through telephone and in-person interactions. Staff must be able to record all those transactions in the same system so that customer history, inventory, order status and payment records remain consistent.

The initial release will be a responsive website with two principal experiences:

1. **Customer storefront:** browse products, manage an account, prepare a cart, select packaging and fulfilment, place orders and track purchases.
2. **Business management portal:** manage products, prices, inventory, customers, orders, payments, delivery/pickup and operational reports.

The existing codebase should be audited and stabilized rather than replaced without evidence. The previous project audit identified critical issues in payment handling, inventory reservation, security and frontend compilation. Those issues must be verified against the current repository and corrected before production launch.

This report consolidates the business requirements and project direction established in prior discussions. Where an exact private identity or contact detail is required, it is deliberately excluded and listed in the **Private Information Register** at the end. Other decisions are expressed as the recommended project baseline so that the document does not contain unresolved generic placeholders.

# 2. Project Background

## 2.1 Business profile

| Attribute | Project baseline |
|---|---|
| Business name | Maharaja Brands |
| Business type | Wholesale grocery and spices |
| Primary location | Udangudi, Thoothukudi District, Tamil Nadu, India |
| Initial service area | Udangudi and nearby villages, subject to owner-approved serviceability |
| Customer languages | Tamil and English |
| Currency | Indian Rupee (INR) |
| Primary customer identifier | Normalized mobile phone number |
| Initial sales platform | Responsive website |
| Future platforms | Android and iOS applications |

The shop sells grocery and spice products, including examples such as Seeragam, Pottukadalai, Sombu, Kadugu, Milagu and Vendhayam. The live catalogue, product names, images, stock quantities and selling prices must be entered and verified by the business owner before launch.

## 2.2 Current business problem

The business needs a consistent way to manage customer interactions and transactions that currently may originate through different channels. When information is spread across calls, messages, manual notes and in-person sales, it becomes difficult to maintain a single accurate view of:

- Customer identity and contact information.
- Previous and current purchases.
- Product availability and stock.
- Agreed selling prices.
- Order preparation and fulfilment status.
- Delivery charges.
- Online and offline payment collection.
- Staff actions and transaction history.

The platform addresses this by making the system of record central, regardless of the channel through which the customer interacts with the shop.

# 3. Vision, Mission and Objectives

## 3.1 Product vision

Build a simple, reliable and scalable digital platform that connects Maharaja Brands with its customers and enables centralized management of all shop operations.

## 3.2 Product mission

Provide customers with a convenient Tamil- and English-language ordering experience while giving the owner and staff a practical tool for running daily operations accurately.

## 3.3 Business objectives

1. Digitize the shop's routine operations.
2. Publish and maintain a product catalogue online.
3. Support customer self-service ordering.
4. Record website, WhatsApp, telephone and in-person sales in one system.
5. Maintain a unified customer profile and purchase history.
6. Manage product pricing and inventory centrally.
7. Support both delivery and customer pickup.
8. Record online and offline payments.
9. Give each staff member an individual account with role-based permissions.
10. Provide operational dashboards and reports.
11. Establish a maintainable foundation for future mobile applications.
12. Enable analytics and AI only after reliable operational data is available.

## 3.4 Success measures

The initial release will be considered operationally successful when:

- Staff can record all sales channels in the same platform.
- A customer can browse, order and view their order history.
- Product and price changes are reflected consistently.
- Inventory movements are traceable.
- Every order is linked to a customer or a controlled walk-in customer record.
- Payment status and fulfilment status are separately visible.
- The owner can monitor daily orders, sales, pending payments and stock alerts.
- Staff can complete their assigned workflows without sharing accounts.
- Critical workflows pass business acceptance testing.
- Production backup and recovery procedures are tested.

# 4. Product Scope

## 4.1 Initial release — web platform

The first release includes:

- Responsive customer storefront.
- Customer registration, login and profile management.
- Product catalogue, categories, search and product details.
- Weight-based quantities and packaging breakdown.
- Shopping cart and checkout.
- Delivery and pickup selection.
- Order creation and tracking.
- Online payment integration.
- Offline payment recording.
- Staff and owner management portal.
- Product, price and inventory management.
- Customer management and purchase history.
- Manual entry of WhatsApp, phone and in-person orders.
- Order notes and order status management.
- Basic operational dashboard and reports.
- Tamil and English interface support.
- Security, audit logging, backup and deployment controls.

## 4.2 Later releases

The following are planned after the core web platform is stable:

- Android application.
- iOS application.
- Push notifications.
- Official WhatsApp Business Platform/API automation.
- Advanced customer segmentation.
- Sales and inventory analytics.
- Demand forecasting.
- Replenishment recommendations.
- AI-assisted business reporting and customer support.

## 4.3 Explicitly excluded from the first release

To keep the initial product focused, the following are not launch blockers:

- Multi-vendor marketplace.
- Public third-party seller onboarding.
- Multi-branch enterprise management.
- Complex loyalty points and rewards.
- Automated accounting or GST filing.
- AI-based automatic purchasing decisions.
- Fully automated WhatsApp ordering before API feasibility, cost and operational rules are validated.

# 5. Stakeholders and Roles

## 5.1 Stakeholders

| Stakeholder | Interest and responsibility |
|---|---|
| Business owner (father) | Final business authority; product, price, inventory, payments, orders, staff and settings |
| Mother | Order processing, order status updates, inventory operations and customer coordination |
| Brother | Operational management with privileges similar to the owner for agreed day-to-day activities |
| Customers | Browse, order, pay, collect or receive products and review purchase history |
| Technical project owner/developer | Requirements, architecture, implementation, testing, deployment and maintenance |

## 5.2 Recommended role model

The application should use backend-enforced role-based access control (RBAC).

### Owner

The owner has full business authority:

- Create, edit, activate and deactivate products.
- Set and modify prices.
- Manage inventory and stock adjustments.
- View and manage all orders.
- Manage customers.
- Record and verify payments.
- Set delivery charges.
- View reports.
- Manage staff accounts and permissions.
- Configure business settings.
- Review audit logs.

### Manager / Brother

The manager should have broad operational privileges similar to the owner for daily shop management:

- Manage orders and order status.
- Manage products and inventory.
- Manage customers.
- Record payment collections.
- Add operational notes.
- View operational reports.

For security and accountability, owner-only permissions should remain restricted by default for account ownership transfer, security configuration, payment credentials, destructive data operations and other critical system settings. The owner can explicitly authorize additional privileges if required.

### Staff / Mother

The staff role should support:

- View assigned or permitted orders.
- Update order preparation and fulfilment statuses.
- Update stock through controlled inventory operations.
- Add internal order notes.
- View the customer and delivery details needed to fulfil an order.
- Record permitted offline collections if authorized.

The final permission matrix should be implemented as explicit permissions, not as frontend-only role checks.

### Customer

Customers can:

- Register and authenticate.
- Manage their profile and saved addresses.
- Browse products.
- Search and filter the catalogue.
- Add products to a cart.
- Select quantity and packaging.
- Select delivery or pickup.
- Place orders.
- Complete online payment where enabled.
- View order status and history.
- Contact the shop.

### Account separation

Every staff member must use a separate account. Shared usernames and passwords are prohibited. Important staff actions must record the acting user and timestamp.

# 6. Customer Identity and Account Management

## 6.1 Customer identity

The normalized mobile phone number is the primary customer identity key.

The system must:

- Normalize phone numbers consistently, including country code.
- Prevent accidental duplicate customer accounts for the same phone number.
- Support customer self-registration.
- Allow authorized staff to create a customer profile.
- Allow a staff-created customer to complete account setup later.
- Link later website orders to the existing customer record.
- Maintain order history against the same customer identity.

Phone number ownership should be verified before granting account access or enabling sensitive account changes.

## 6.2 Authentication baseline

Recommended initial approach:

- Phone-number-based login.
- OTP verification through a properly configured SMS/verification provider.
- Secure session/token handling.
- Rate limiting for OTP requests and verification attempts.
- Account recovery through verified contact ownership.
- Separate staff authentication and authorization policies where appropriate.

The existing project audit reported that an OTP function had no SMS gateway integrated. This must be treated as incomplete until an actual provider is configured and tested.

## 6.3 Customer-created profiles

Customers may register independently through the website. They should be able to maintain:

- Name.
- Verified phone number.
- Saved addresses.
- Preferred language.
- Order history.
- Account settings.

## 6.4 Staff-created profiles

If a customer orders by phone, WhatsApp or in person and does not have an account, authorized staff can create or locate the customer's profile using the phone number. The customer can later verify the number and complete account setup.

Staff must not create duplicate records merely because a customer uses a different sales channel.

# 7. Product Catalogue and Pricing

## 7.1 Product data

Each product should support:

- Unique product ID/SKU.
- Tamil display name.
- English display name.
- Product description.
- Category.
- Product image.
- Active/inactive status.
- Available packaging configurations.
- Selling price rules.
- Inventory quantity and unit.
- Low-stock threshold.
- Creation and update timestamps.
- User who made the latest change.

The live catalogue and all commercial values must be entered and approved by the owner. Example product names in this report are illustrative catalogue examples, not a verified complete inventory.

## 7.2 Product categories

The system should support configurable categories rather than hard-coding a fixed list. The owner or authorized manager should be able to add, edit, reorder and deactivate categories.

## 7.3 Pricing rules

The backend must be the source of truth for price calculations.

The initial pricing model should support configurable prices by product and packaging option. It must not assume that every packet price is a perfectly proportional fraction of a kilogram price.

For every order item, the system should preserve a price snapshot so later price changes do not alter historical orders.

## 7.4 Discounts

Discounts and coupons should not be enabled by default until the owner defines the business rules. If introduced, the backend must validate eligibility and calculate the discount authoritatively.

# 8. Weight-Based Ordering and Packaging

This is a core business requirement.

Customers purchase a total quantity of a product, while the shop may pack that quantity into one or more packet sizes.

Example: a customer orders 1 kg of Seeragam.

| Packaging choice | Packet count | Total weight |
|---|---:|---:|
| 50g packets | 20 | 1,000g |
| 100g packets | 10 | 1,000g |
| Mixed packaging | Combination of packet sizes | 1,000g |

The application must store the following separately:

- Total ordered weight.
- Unit of measurement.
- Packaging breakdown.
- Number of packets for each packaging size.
- Product price snapshot.
- Item subtotal.
- Any packaging charge, if the owner later configures one.

The system must validate that the sum of the packaging breakdown equals the total ordered weight. It must not treat packet count as the total bulk quantity.

The inventory ledger should track the underlying product stock in a consistent base unit, such as grams or kilograms. Packaging materials can be tracked separately if the business later needs that level of control.

# 9. Inventory Management

## 9.1 Required capabilities

- Add stock.
- Record stock received.
- Adjust stock with a reason.
- Reserve stock for accepted orders.
- Release reservations when an order is cancelled or rejected.
- Deduct fulfilled stock according to the approved fulfilment policy.
- View available, reserved and physical stock.
- Configure low-stock thresholds.
- View stock movement history.
- Identify the staff member who performed an adjustment.

## 9.2 Inventory integrity

Inventory changes must be performed by backend services using validated, atomic operations where necessary.

The availability calculation must account for reserved stock:

**Available stock = physical stock − reserved stock**

An order must not reserve more stock than is available. Concurrent order attempts must not create negative stock or overselling.

Every stock movement must have a reason and a reference where applicable, such as an order ID, purchase receipt or manual adjustment.

## 9.3 Inventory release and deduction

Recommended baseline:

- Validate and reserve stock when an order is accepted for processing.
- Release reserved stock if the order is cancelled or rejected before fulfilment.
- Convert the reservation into a completed stock deduction when the order is fulfilled.
- Maintain a complete movement history.

The final timing should be consistent across online and staff-entered orders.

# 10. Sales Channels and Unified Order Intake

## 10.1 Supported channels

The platform must record orders from:

1. Website.
2. WhatsApp.
3. Telephone.
4. In-person shop purchases.

Each order must include an order-source field.

## 10.2 Website orders

Customers can browse the catalogue, add items to a cart, select packaging and fulfilment, provide the required details and submit an order.

## 10.3 WhatsApp orders

WhatsApp is the preferred customer communication channel. The first release should support an assisted workflow:

1. Customer contacts the shop through WhatsApp.
2. Staff identifies or creates the customer profile.
3. Staff records the requested products and quantities in the management portal.
4. The system creates a normal order with source `WHATSAPP`.
5. Staff confirms the order and communicates relevant details through WhatsApp.

A website click-to-chat link may open a prefilled message, but it does not itself create a backend order.

Official WhatsApp Business Platform/API integration is a separate enhancement. It requires feasibility checks for account eligibility, approved templates, message policies, provider configuration and recurring costs. The project must not claim full WhatsApp automation until the integration is implemented and tested.

## 10.4 Telephone orders

Staff should be able to search for the customer by phone number, create or select the profile, record products and quantities, choose fulfilment and create an order with source `PHONE`.

## 10.5 In-person orders

Staff should be able to record counter sales through the same system with source `IN_PERSON`. The workflow should be optimized for quick entry and should not require the customer to create an online account at the counter.

Where the buyer is unknown or declines to provide details, the system may use a controlled walk-in customer record, subject to the owner's reporting and privacy policy. It must not falsely associate an anonymous sale with another customer's profile.

# 11. Order Management

## 11.1 Order record

Every order should include:

- Unique order number.
- Customer reference, or controlled walk-in reference where applicable.
- Order source.
- Item details.
- Product and price snapshots.
- Total quantity and packaging breakdown.
- Subtotal.
- Discount, if applicable.
- Delivery fee, if applicable.
- Final payable amount.
- Fulfilment method.
- Delivery-address snapshot or pickup details.
- Payment method and status.
- Order status.
- Customer-visible notes, where applicable.
- Internal staff notes.
- Created, updated and completed timestamps.
- Staff user responsible for manual entry or status changes.

## 11.2 Recommended order lifecycle

1. **Placed:** order has been submitted or entered by staff.
2. **Awaiting review/payment:** order requires business review or payment verification.
3. **Confirmed:** shop accepts the order.
4. **Preparing:** staff is packing or preparing items.
5. **Ready for pickup:** pickup order is ready.
6. **Out for delivery:** delivery order has been dispatched.
7. **Completed:** customer has received the order or completed pickup.

Additional terminal or exception states:

- Rejected.
- Cancelled.
- Payment failed.
- Refund pending.
- Refunded.

The implementation must define allowed transitions and which roles can perform them. A status must not be changed arbitrarily from any state.

## 11.3 Order notes

Internal notes must be visible only to authorized staff. Customer-visible messages must be stored separately so internal operational comments are never accidentally exposed.

## 11.4 Historical order integrity

An order must retain the product name, price, quantity, packaging, address and other relevant values as they were when the order was placed or confirmed. Editing the current customer address or product catalogue must not silently modify historical orders.

# 12. Delivery and Pickup

## 12.1 Fulfilment options

Both delivery and pickup are supported.

### Delivery

- Customer selects delivery.
- Customer selects or enters an address.
- The shop reviews serviceability.
- The father or authorized person manually determines the delivery fee for each order.
- The agreed delivery fee is stored on the order.
- Staff can update preparation and dispatch statuses.
- The order preserves the address snapshot from placement.

### Pickup

- Customer selects pickup.
- Staff prepares the order.
- Staff marks the order ready for pickup.
- Staff marks it completed after handover.

## 12.2 Service-area policy

The initial service area is Udangudi and nearby villages. Exact serviceable locations must be maintained as an owner-approved list in business settings. Until a location is explicitly approved, the website should not promise delivery to it. Staff can confirm exceptional requests manually.

## 12.3 Delivery charge policy

Delivery charge is determined manually by the father for each order. The amount must be stored as part of the order and included in the final payable amount. A later change to general delivery settings must not change an existing order's fee.

## 12.4 Default launch policy

Until the owner explicitly defines minimum-order, free-delivery and delivery-schedule policies:

- Do not advertise a minimum order amount.
- Do not advertise free delivery thresholds.
- Do not promise fixed delivery hours or days.
- Require staff confirmation of delivery availability and fee before order acceptance.

This is a safe operational baseline, not an unresolved software placeholder.

# 13. Payment Management

## 13.1 Supported payment modes

- Online payment through the selected gateway.
- Offline payment collected by the father or authorized staff.

Razorpay is the proposed online payment gateway based on the existing project direction.

## 13.2 Online payment workflow

1. Customer submits checkout details.
2. Backend validates products, quantities, stock, delivery fee and payable amount.
3. Backend calculates the final amount.
4. Backend creates a payment order with the gateway.
5. Customer completes payment.
6. Backend verifies the gateway response and signature.
7. A verified webhook/event is processed idempotently.
8. Payment and order records are updated.
9. The customer receives the appropriate confirmation.

The frontend must never be trusted as the authority for the final amount. Payment verification must be server-side.

## 13.3 Offline payment workflow

1. Staff records the amount collected.
2. Staff selects the payment method.
3. Staff records collection time and any reference or note.
4. System records the staff member who updated the payment.
5. Payment status is updated according to the recorded amount and order balance.

## 13.4 Payment states

The system should support:

- Pending.
- Pending verification.
- Partially paid, if enabled by the owner.
- Paid.
- Failed.
- Refund pending.
- Refunded.

The payment state and order state must remain separate. An order can be confirmed or prepared according to business policy without incorrectly implying that its payment is complete.

## 13.5 Reconciliation and audit

Payment records must include gateway references where applicable, amounts, timestamps, verification results and manual collection history. Duplicate gateway events must not create duplicate payments or duplicate stock deductions.

# 14. WhatsApp and Customer Communication

## 14.1 Initial capabilities

- Website WhatsApp contact link.
- Prefilled enquiry or order summary message.
- Staff-assisted WhatsApp order entry.
- Manual sharing of order confirmation and updates.
- Recording the order source as WhatsApp.
- Sharing only the customer and order information needed for fulfilment.

## 14.2 Future API integration

Official WhatsApp integration may later support approved automated notifications and structured order interactions. It must be designed around WhatsApp's current business policies, consent requirements, template requirements and pricing.

The system should remain usable even if WhatsApp delivery fails. Order records and status updates must be persisted independently of message delivery.

# 15. Notifications

The platform should support notifications for:

- Order placed.
- Order accepted or rejected.
- Payment success or failure.
- Preparation started.
- Ready for pickup.
- Out for delivery.
- Order completed.
- Cancellation or refund updates.

Initial release may use website status visibility and staff-assisted WhatsApp communication. SMS and automated WhatsApp messages can be added after provider configuration. Push notifications are planned for mobile applications.

Notification attempts, results and failures should be logged where an automated provider is used.

# 16. Business Management Portal

## 16.1 Main navigation

Recommended management portal sections:

1. Dashboard.
2. Orders.
3. Products.
4. Categories.
5. Inventory.
6. Customers.
7. Payments.
8. Delivery and pickup.
9. Reports.
10. Staff and permissions.
11. Business settings.
12. Audit history.

Navigation and actions must be permission-aware.

## 16.2 Dashboard

The dashboard should show:

- Today's order count.
- Pending orders.
- Orders being prepared.
- Ready and dispatched orders.
- Completed orders.
- Today's sales total.
- Pending payment amount.
- Recent payments.
- Low-stock products.
- Recent customers and orders.

Dashboard metrics must be calculated from persisted business records, not from hard-coded sample values.

## 16.3 Reports

Initial operational reports:

- Daily, weekly and monthly order totals.
- Sales by channel.
- Sales by product.
- Customer purchase history.
- Repeat-customer activity.
- Inventory movements.
- Low-stock products.
- Payment collections by method.
- Pending payments.
- Delivery and pickup volumes.

Profit and margin reporting should only be enabled when purchase costs, expenses and stock valuation are reliably recorded. Revenue must not be presented as profit.

# 17. UI/UX and Localization

## 17.1 Design principles

- Mobile-first responsive design.
- Clear product information and pricing.
- Simple checkout.
- Minimal steps for staff order entry.
- Clear order and payment statuses.
- Accessible text sizes and contrast.
- Consistent components and navigation.
- Useful empty, loading and error states.
- Avoid unnecessary complexity for daily shop operations.

## 17.2 Language support

The platform must support Tamil and English.

- Tamil content should use correct Tamil script.
- English content should be available for all major screens.
- Language selection should be consistent.
- Product search should support Tamil and English names.
- Tanglish search support may be added where practical.
- Language support must cover validation messages, checkout, order statuses and staff screens, not only the home page.

# 18. Functional Requirements

The following IDs provide a traceable baseline for implementation and acceptance testing.

| ID | Requirement |
|---|---|
| FR-001 | Customers can register and log in using a verified phone number. |
| FR-002 | Staff can create or locate a customer profile using a phone number. |
| FR-003 | The system prevents accidental duplicate customer profiles. |
| FR-004 | Customers can manage profile details and saved addresses. |
| FR-005 | Customers can browse and search active products. |
| FR-006 | Products support Tamil and English display names. |
| FR-007 | Authorized users can manage products, categories, images and prices. |
| FR-008 | Products support configurable packaging options. |
| FR-009 | Orders store total weight separately from packet count and packaging breakdown. |
| FR-010 | The system validates that packaging weights equal the ordered total weight. |
| FR-011 | Customers can add, update and remove cart items. |
| FR-012 | Customers can select delivery or pickup. |
| FR-013 | Delivery fee can be entered or approved manually for each order. |
| FR-014 | An order preserves its placement-time delivery address. |
| FR-015 | Customers can place website orders. |
| FR-016 | Staff can record WhatsApp orders. |
| FR-017 | Staff can record telephone orders. |
| FR-018 | Staff can record in-person sales. |
| FR-019 | Every order records its sales channel. |
| FR-020 | Every identified customer can view their order history. |
| FR-021 | Authorized staff can update order statuses through valid transitions. |
| FR-022 | Authorized staff can add internal order notes. |
| FR-023 | The system supports online payment through a verified gateway. |
| FR-024 | Authorized staff can record offline payment collection. |
| FR-025 | Payment status is maintained separately from order status. |
| FR-026 | The system validates stock availability before accepting/reserving stock. |
| FR-027 | Stock movements are recorded with reason, user and reference. |
| FR-028 | Cancelled or rejected orders release applicable stock reservations. |
| FR-029 | The system provides low-stock visibility. |
| FR-030 | The system enforces backend role permissions. |
| FR-031 | Each staff member uses an individual account. |
| FR-032 | The owner can manage staff access. |
| FR-033 | The system provides operational dashboard metrics. |
| FR-034 | The system provides sales, order, customer and inventory reports. |
| FR-035 | The system supports Tamil and English throughout the main workflows. |
| FR-036 | The system records important business actions in audit logs. |
| FR-037 | Payment gateway events are processed safely and idempotently. |
| FR-038 | The system retains historical order price and product snapshots. |
| FR-039 | Notification failures do not erase or reverse order updates. |
| FR-040 | The system provides controlled handling for walk-in sales without falsely assigning them to a named customer. |

# 19. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-001 | The customer storefront must work on current mobile and desktop browsers. |
| NFR-002 | The interface must be responsive and usable on common smartphone screen sizes. |
| NFR-003 | Business rules and authorization must be enforced on the backend. |
| NFR-004 | Sensitive credentials must be stored in server-side secret configuration. |
| NFR-005 | Production traffic must use HTTPS. |
| NFR-006 | Passwords, where used, must be securely hashed. |
| NFR-007 | OTP and authentication endpoints must be rate-limited. |
| NFR-008 | APIs must validate and sanitize incoming data. |
| NFR-009 | Critical inventory and payment operations must be consistent under concurrent requests. |
| NFR-010 | Payment event handling must be idempotent. |
| NFR-011 | The system must maintain logs for important operational and security events. |
| NFR-012 | Database backups and restore procedures must be documented and tested. |
| NFR-013 | Errors must be logged without exposing secrets or sensitive customer information. |
| NFR-014 | The backend must expose documented APIs suitable for future mobile clients. |
| NFR-015 | The application must provide loading, empty, success and error states. |
| NFR-016 | The system must support maintainable automated tests and deployment procedures. |
| NFR-017 | Customer data must be accessible only to authorized users and for legitimate business purposes. |
| NFR-018 | The platform must be monitored for availability, application errors and critical integration failures. |

# 20. Recommended Technical Architecture

## 20.1 Technology baseline

| Layer | Recommended technology | Responsibility |
|---|---|---|
| Customer web | React + Vite | Customer storefront |
| Styling | Tailwind CSS | Responsive UI |
| Client state | Zustand | Frontend state management |
| Backend | Node.js + Express + TypeScript | APIs and business logic |
| Database | MongoDB + Mongoose | Persistent business records |
| Shared package | TypeScript | Shared types, constants and utilities |
| Authentication | Phone verification + secure token/session design | Identity and access |
| Payments | Razorpay, subject to account and integration validation | Online payments |
| Product image storage | Cloudinary | Image storage and delivery |
| Future mobile | React Native + Expo | Android and iOS |
| AI services | Gemini API, later phase | Optional intelligence features |

This stack follows the existing repository direction. It is a proposed baseline, not a claim that all integrations are already production-ready.

## 20.2 Architecture principles

1. Backend is the authoritative source for business rules and calculations.
2. All sales channels use common order-management services.
3. Customer identity is centralized.
4. Authorization is enforced on every protected backend operation.
5. Payment verification is server-side.
6. Inventory updates use consistent transactional or atomic mechanisms.
7. Historical orders preserve commercial snapshots.
8. Shared types reduce duplication across frontend and backend.
9. API contracts support future mobile clients.
10. Sensitive actions are auditable.

## 20.3 High-level architecture

```mermaid
flowchart TD
    C[Customers] --> WEB[Customer Web App]
    C --> WA[WhatsApp]
    STAFF[Owner and Staff] --> ADMIN[Management Portal]
    WA --> ADMIN
    PHONE[Telephone Orders] --> ADMIN
    WALKIN[In-person Sales] --> ADMIN

    WEB --> API[Backend API]
    ADMIN --> API

    API --> AUTH[Authentication and RBAC]
    API --> CUSTOMER[Customer Service]
    API --> PRODUCT[Product and Inventory Service]
    API --> ORDER[Order Service]
    API --> PAYMENT[Payment Service]
    API --> REPORT[Reporting Service]
    API --> NOTIFY[Notification Service]

    AUTH --> DB[(MongoDB)]
    CUSTOMER --> DB
    PRODUCT --> DB
    ORDER --> DB
    PAYMENT --> DB
    REPORT --> DB
    NOTIFY --> DB

    PAYMENT --> RAZORPAY[Razorpay]
    PRODUCT --> CLOUDINARY[Cloudinary]
    NOTIFY --> PROVIDERS[WhatsApp / SMS Providers]

    API --> MOBILE[Future Android and iOS Apps]
```

## 20.4 Repository strategy

The existing repository contains `server`, `client`, `admin` and `shared` areas. Preserve the current structure unless the architecture review demonstrates a clear reason to change it.

Recommended responsibility:

- `server/`: API, business logic, database models, integrations and tests.
- `client/`: customer-facing web experience.
- `admin/`: management portal if retained as a separate application.
- `shared/`: shared types, constants, validation contracts and utilities.
- `docs/`: requirements, audit, architecture, database, API, UI/UX, testing and deployment documentation.

The current `admin/` directory was reported as empty and not included in root workspaces. Decide whether to build it separately or implement a protected management area before beginning major UI work.

# 21. Existing Project Audit — Findings and Required Actions

A previous analysis-only Antigravity audit examined the repository and created twelve documents under `docs/project-audit/`. The audit did not modify application code.

## 21.1 Audit validation results

| Validation | Previous result | Interpretation |
|---|---|---|
| Shared package build | Passed | Shared package compiled at audit time |
| Backend TypeScript check | Passed | Backend type check passed at audit time |
| Customer frontend TypeScript check | Failed | Frontend was not build-ready |
| Backend automated tests | Interrupted during MongoDB Memory Server startup | Test suite result is unknown |
| Production readiness | Not established | Production launch must not proceed on the basis of this audit alone |

## 21.2 Reported frontend issues

- Parse error in `client/src/pages/Checkout.tsx` around line 646.
- Broken relative imports in most customer pages.
- `App.tsx` imported a nonexistent `useAuth`.
- `Header.tsx` referenced a nonexistent `itemCount`.
- `authStore.tsx` called address endpoints not implemented by the server.
- Additional defects may exist because the frontend validation did not complete.

## 21.3 Reported backend issues

- Admin orders route was shadowed by a dynamic order-ID route.
- Payment verification deducted stock only for the first order item.
- Stock reservation checked availability incorrectly by not accounting for existing reservations.
- Stock reservation attempted to construct an ObjectId from an order-number string.
- OTP functionality had no SMS gateway integrated.
- Checkout logic did not fully account for sale prices, coupons, delivery fees and location rules.
- Razorpay checkout trusted a client-supplied amount.
- Razorpay webhook route was missing.
- Admin settings endpoint exposed sensitive configuration values.
- MongoDB transaction support required a replica-set-capable deployment.
- Cloudinary upload endpoint was incomplete.
- Push notification triggers were missing.
- Tamil localization was incomplete.
- Production audit logging and compliance work remained incomplete.

## 21.4 Required audit response

Before implementation:

1. Re-run the audit against the current working tree.
2. Confirm whether each reported issue still exists.
3. Reproduce critical defects with focused tests.
4. Prioritize security, payment and inventory integrity.
5. Repair the customer frontend compilation and integration defects.
6. Complete payment gateway verification and webhook handling.
7. Implement safe image upload.
8. Complete localization for the agreed release scope.
9. Add audit logging and operational monitoring.
10. Record evidence for every issue marked resolved.

Do not assume that a historical line number or defect remains unchanged. Inspect the current code before editing.

# 22. Security, Privacy and Data Integrity

The platform will process customer contact details, addresses, order records and payment-related references.

Required controls:

- Do not expose API keys, gateway secrets or private configuration to the browser.
- Store secrets only in secure server-side environment configuration.
- Use HTTPS in production.
- Hash passwords securely if password authentication is supported.
- Verify phone ownership before granting account access.
- Rate-limit login, OTP and sensitive endpoints.
- Enforce role permissions in backend middleware/services.
- Validate all request bodies and identifiers.
- Verify payment signatures and gateway events.
- Avoid storing raw card credentials.
- Restrict access to customer addresses and order information.
- Record staff identity for sensitive operations.
- Keep internal notes separate from customer-visible messages.
- Back up the database and test restoration.
- Define data retention and deletion practices appropriate to the business and applicable law.

## 22.1 Data integrity requirements

- Order totals must be calculated on the backend.
- Product and price snapshots must be retained in orders.
- Delivery fee must be stored per order.
- Address snapshots must be retained.
- Payment records must be independently traceable.
- Inventory movements must be auditable.
- Repeated webhook events must not duplicate payments or stock movements.
- Failed notifications must not corrupt order state.
- Historical records must not silently change when catalogue or customer data changes.

# 23. Testing and Quality Assurance

## 23.1 Unit tests

Test at minimum:

- Product price calculation.
- Packaging and weight validation.
- Cart subtotal and order total.
- Delivery fee calculation.
- Discount calculation if introduced.
- Inventory availability and reservation.
- Stock release and deduction.
- Order state transitions.
- Payment verification logic.
- Role permissions.
- Customer phone normalization and duplicate detection.

## 23.2 Integration tests

Test:

- Registration and authentication.
- Product and category APIs.
- Image upload.
- Inventory operations.
- Customer profile management.
- Website order creation.
- Staff-entered order creation for all channels.
- Razorpay order creation and verification.
- Webhook handling and duplicate events.
- Offline payment recording.
- Delivery and pickup status updates.
- Reporting endpoints.

## 23.3 End-to-end scenarios

1. New customer registers and completes a website order.
2. Existing customer places another order and sees purchase history.
3. Staff creates a customer profile for a telephone order.
4. Staff records a WhatsApp order against an existing customer.
5. Staff records an in-person sale.
6. Customer selects delivery and receives a manually assigned fee.
7. Customer selects pickup.
8. Customer pays online and the backend verifies payment.
9. Staff records an offline collection.
10. Staff prepares, dispatches and completes an order.
11. Customer changes a saved address while an existing order retains its original address.
12. Two simultaneous orders attempt to reserve limited stock.
13. An order is cancelled and its reservation is released.
14. An unauthorized role attempts a restricted action and is denied.

## 23.4 Business acceptance testing

The owner and staff must test the platform using realistic products, prices, packaging, customer interactions and fulfilment scenarios before launch.

A feature is not complete merely because its screen exists. It is complete when its business rules, backend behavior, permissions, error handling and acceptance tests work.

# 24. Development Methodology and Roadmap

Use an incremental Agile approach. Build, test and validate working functionality in small releases.

## Phase 0 — Requirements baseline

Deliverables:

- Consolidated BRD.
- Consolidated SRS.
- Confirmed role/permission matrix.
- Order and payment workflows.
- Product and packaging rules.
- Private business information collected securely.
- Decision log.
- Acceptance criteria.

Exit condition: business owner validates the business workflows and commercial rules.

## Phase 1 — Architecture and critical stabilization

Deliverables:

- Approved architecture.
- Database design.
- API contract baseline.
- Security review.
- Current-code audit.
- Critical payment and inventory fixes.
- Working frontend build.
- Test environment.

Exit condition: critical security and data-integrity defects are resolved and verified.

## Phase 2 — Authentication and roles

Deliverables:

- Customer registration and login.
- Staff accounts.
- Role-based authorization.
- Customer profile management.
- Phone normalization and duplicate prevention.
- Account recovery workflow.

Exit condition: customer and staff access paths pass permission tests.

## Phase 3 — Product and inventory

Deliverables:

- Product catalogue.
- Categories.
- Product images.
- Price management.
- Packaging configuration.
- Weight calculations.
- Inventory ledger.
- Stock reservation and release.
- Low-stock indicators.

Exit condition: product and stock operations pass business and concurrency tests.

## Phase 4 — Orders and checkout

Deliverables:

- Cart.
- Checkout.
- Delivery/pickup selection.
- Backend order calculation.
- Order creation.
- Address snapshots.
- Order lifecycle.
- Internal notes.
- Staff order entry.

Exit condition: website and staff-created orders share a consistent workflow.

## Phase 5 — Payments and fulfilment

Deliverables:

- Razorpay integration.
- Server-side verification.
- Webhook processing.
- Offline payment recording.
- Payment reconciliation.
- Delivery and pickup status management.

Exit condition: online and offline payment scenarios pass verification and reconciliation tests.

## Phase 6 — Sales channels and communication

Deliverables:

- WhatsApp assisted-order workflow.
- Phone order entry.
- In-person sales entry.
- Source-channel reporting.
- WhatsApp contact links and manual updates.
- Notification framework.

Exit condition: every supported sales channel records transactions in the same system.

## Phase 7 — Reporting and operational readiness

Deliverables:

- Dashboard.
- Sales and order reports.
- Customer purchase history.
- Inventory reports.
- Audit history.
- Backups.
- Monitoring.
- User guides.

Exit condition: owner and staff can run the daily workflow and recover from common operational failures.

## Phase 8 — Production launch

Deliverables:

- Production deployment.
- Domain and HTTPS.
- Production database.
- Secrets configuration.
- Payment production configuration.
- Backup and restore validation.
- Monitoring and rollback plan.
- Business acceptance sign-off.

Exit condition: controlled production release and successful operational verification.

## Phase 9 — Mobile applications

Use React Native + Expo as the recommended future direction, reusing the backend APIs and shared TypeScript package where appropriate.

## Phase 10 — Analytics and AI

Introduce advanced reporting, demand forecasting and AI-assisted workflows after the business has collected reliable transaction and inventory data.

# 25. Definition of Done

A feature can be marked complete only when:

- Its requirement and acceptance criteria are documented.
- UI and API behavior are implemented.
- Backend validation is present.
- Authorization is enforced and tested.
- Data is stored correctly.
- Failure and edge cases are handled.
- Relevant automated tests pass.
- The user interface is validated on supported screen sizes.
- The feature works with realistic business data.
- Documentation is updated.
- Business acceptance is recorded where the feature changes shop operations.

# 26. Deployment and Operations

The initial web platform requires:

- Frontend hosting.
- Backend hosting.
- Production MongoDB deployment.
- Domain name and HTTPS.
- Secure environment configuration.
- Cloudinary configuration.
- Razorpay production configuration.
- Error logging and monitoring.
- Database backups.
- Restore testing.
- Deployment and rollback procedures.

Maintain separate development, staging and production environments. Production credentials must never be committed to source control or embedded in frontend code.

The database deployment must support the transaction semantics required by the chosen inventory and payment workflows. If MongoDB transactions are used, deploy on a replica-set-capable configuration and test it in staging.

# 27. Future Analytics and AI

AI is a future enhancement, not a dependency for the initial launch.

Once reliable transaction and stock history exists, potential capabilities include:

- Product demand trends.
- Inventory replenishment recommendations.
- Seasonal demand analysis.
- Repeat-purchase insights.
- Customer purchase summaries.
- Sales trend explanations.
- Natural-language business reports.
- AI-assisted customer support.

Predictions must be labelled as estimates and must not automatically change stock, prices or purchase orders without an authorized human decision.

Revenue, gross profit and net profit must be clearly distinguished. Profit analysis requires purchase cost and expense records.

# 28. Risk Register

| Risk | Impact | Mitigation |
|---|---|---|
| Incorrect product catalogue or price | Incorrect billing and customer disputes | Owner-approved catalogue and price review |
| Incorrect packaging calculation | Wrong quantity or billing | Centralized unit conversion and validation |
| Overselling | Order fulfilment failure | Atomic stock reservation and concurrency tests |
| Payment mismatch | Financial loss or disputes | Server-side verification and reconciliation |
| Duplicate customers | Fragmented purchase history | Normalized phone identity and duplicate checks |
| Unauthorized staff actions | Data and financial risk | Backend RBAC and audit logging |
| WhatsApp API cost or approval constraints | Delayed automation | Start with staff-assisted order intake |
| Poor connectivity | Interrupted shop operations | Clear retry/error handling and resilient data persistence |
| Incomplete backup strategy | Business data loss | Automated backups and restore drills |
| Complex staff interface | Low adoption | Usability testing with actual staff |
| Premature AI features | Misleading recommendations | Defer until sufficient reliable data exists |
| Unverified production configuration | Outage or security exposure | Staging validation and release checklist |

# 29. Project Documentation Deliverables

Maintain the following project documentation:

| Document | Purpose |
|---|---|
| `BRD.md` | Business objectives, stakeholders, processes and business rules |
| `SRS.md` | Functional and non-functional requirements |
| `ARCHITECTURE.md` | Components, boundaries, integrations and design decisions |
| `DATABASE_DESIGN.md` | Collections, relationships, indexes and data lifecycle |
| `API_SPECIFICATION.md` | Endpoints, payloads, validation and authorization |
| `RBAC_MATRIX.md` | Roles, permissions and protected operations |
| `ORDER_WORKFLOW.md` | Order states, transitions and inventory/payment effects |
| `PAYMENT_WORKFLOW.md` | Online/offline payment lifecycle and reconciliation |
| `UI_UX_SPECIFICATION.md` | Screens, navigation, responsive behavior and localization |
| `TEST_STRATEGY.md` | Test levels, scenarios and acceptance criteria |
| `DEPLOYMENT.md` | Environments, release, backup, monitoring and rollback |
| `USER_GUIDE.md` | Customer and staff instructions |
| `DECISION_LOG.md` | Approved decisions, rationale and change history |

# 30. Final Evaluation

## 30.1 Business feasibility

**Evaluation: Feasible, subject to operational validation.**

The proposed platform directly addresses the need to centralize products, customers, orders, inventory and payments. The multi-channel model is particularly important because the shop must continue to support customers who prefer WhatsApp, phone calls and in-person purchases rather than forcing everyone to use the website.

The most important business dependency is the accuracy of the product catalogue, prices, packaging rules, delivery decisions and staff permissions. These must be validated by the owner before production use.

## 30.2 Technical feasibility

**Evaluation: Feasible using the existing technology direction, but not yet production-ready.**

The current React, Express, TypeScript and MongoDB foundation is suitable for the proposed scope. The existing audit, however, identified critical payment, inventory, security and frontend issues. The project should not be considered production-ready until these are revalidated and resolved.

A full rewrite is not recommended as the default. First determine which existing modules are reusable, which need repair and which require replacement.

## 30.3 Scope feasibility

**Evaluation: The full vision is achievable if delivered in phases.**

Trying to deliver web, mobile, WhatsApp automation, analytics and AI simultaneously would increase risk and delay the core business value.

The recommended sequence is:

1. Stabilize the existing web platform.
2. Deliver customer and staff authentication.
3. Deliver product, packaging and inventory management.
4. Deliver unified order management.
5. Deliver payment and fulfilment workflows.
6. Integrate assisted sales channels.
7. Complete reporting, security and production readiness.
8. Expand to mobile and AI capabilities.

## 30.4 Operational feasibility

**Evaluation: Strong potential, provided the staff workflow remains simple.**

The platform will only be successful if the owner and staff consistently record all sales and stock movements. The management portal must make telephone, WhatsApp and in-person order entry fast and straightforward.

The system should reduce duplicate work rather than create an additional administrative burden.

## 30.5 Security and reliability

**Evaluation: Major implementation work remains.**

Payment verification, secret handling, inventory concurrency, role enforcement, audit logs, backups and recovery must be treated as release requirements, not optional improvements.

## 30.6 Overall project assessment

| Dimension | Assessment |
|---|---|
| Business value | High |
| Business feasibility | Feasible |
| Technical feasibility | Feasible with remediation |
| Existing implementation readiness | Not production-ready |
| Requirements completeness | Consolidated baseline; owner validation required |
| Security readiness | Not established |
| Payment readiness | Not established |
| Inventory integrity | Requires correction and testing |
| Web launch readiness | Not established |
| Mobile readiness | Future phase |
| AI readiness | Future phase after data collection |

**Overall conclusion:** Proceed with the project, but do not launch the current implementation or start a broad feature expansion until the requirements baseline, architecture and critical audit findings have been validated.

# 31. Final Project Direction

Maharaja Brands 2.0 will be developed as a centralized digital commerce and shop-management platform.

Its defining principle is:

**One business system. Multiple sales channels. One customer record. One order history. Consistent inventory and payment records.**

The initial objective is not to build the largest possible feature set. It is to create a reliable system that the business can use every day.

The immediate next milestone is to validate this requirements baseline with the business owner, finalize the private business information and product catalogue, re-audit the current codebase, and produce the approved architecture and implementation backlog.

---

# APPENDIX A — PRIVATE INFORMATION REGISTER

The following information is intentionally excluded from the main report. Replace these entries only in a private, access-controlled business configuration document or secure deployment settings. Do not publish personal contact details in public project documentation or source code.

| Private field | Where it is used | Handling |
|---|---|---|
| Business owner's full legal name | Business profile, invoices or owner account | Enter privately after owner confirmation |
| Business owner's personal/mobile number | Business contact and owner account | Verify before production use |
| Mother's full name and personal/mobile number | Staff account | Collect only if required |
| Brother's full name and personal/mobile number | Staff account | Collect only if required |
| Official business email address | Business contact and notifications | Verify before production use |
| Exact shop/street address | Contact page, fulfilment and business records | Confirm and store privately |
| WhatsApp Business phone number | Customer contact and future integration | Confirm account ownership and use |
| Domain ownership and registrar credentials | Production deployment | Never put credentials in Markdown or source control |
| Razorpay key ID and secret | Payment integration | Store in secure server-side environment configuration |
| Cloudinary credentials | Image storage | Store in secure server-side environment configuration |
| Gemini API key | Future AI integration | Store in secure server-side environment configuration |
| SMS/OTP provider credentials | Authentication | Store in secure server-side environment configuration |
| Database connection string and credentials | Backend deployment | Store in secure server-side environment configuration |
| Hosting account credentials | Deployment | Store in a password manager or secret manager |

**Privacy rule:** Never commit personal phone numbers, private email addresses, passwords, API keys, database credentials, payment secrets or hosting credentials to a public repository.

# APPENDIX B — BUSINESS DATA TO COLLECT BEFORE LAUNCH

These are operational datasets, not missing sections of this report. They must be collected from the actual business rather than invented.

1. Approved product catalogue.
2. Tamil and English product names.
3. Product categories.
4. Product images.
5. Selling prices for every available packaging option.
6. Stock quantity and stock unit for each product.
7. Low-stock threshold for each product.
8. Approved delivery villages/locations.
9. Business operating and delivery schedule.
10. Customer support contact details.
11. Staff accounts and approved permissions.
12. Payment methods enabled for customers.
13. Cancellation, refund and order-rejection policy.

The business owner must approve these datasets before production launch.

# APPENDIX C — RELEASE ACCEPTANCE CHECKLIST

## Requirements and business approval
- [ ] Owner has reviewed and approved business workflows.
- [ ] Product catalogue and selling prices are verified.
- [ ] Packaging and weight rules are verified.
- [ ] Staff roles and permissions are approved.
- [ ] Delivery and pickup policies are approved.
- [ ] Payment and cancellation rules are approved.

## Technical readiness
- [ ] Current repository audit is complete.
- [ ] Frontend production build passes.
- [ ] Backend type check passes.
- [ ] Automated test suite passes in a supported test environment.
- [ ] Payment verification and webhook tests pass.
- [ ] Inventory concurrency tests pass.
- [ ] RBAC tests pass.
- [ ] Sensitive configuration is not exposed.
- [ ] Backup and restore are tested.
- [ ] HTTPS and production monitoring are enabled.

## Business acceptance
- [ ] Customer registration and ordering tested.
- [ ] WhatsApp-assisted order tested.
- [ ] Telephone order tested.
- [ ] In-person sale tested.
- [ ] Delivery workflow tested.
- [ ] Pickup workflow tested.
- [ ] Online payment tested.
- [ ] Offline payment recording tested.
- [ ] Customer history tested.
- [ ] Staff workflows tested by actual users.

**Release rule:** Do not mark the platform production-ready until all critical security, payment, inventory and business acceptance checks pass.
