# Maharaja Brands 2.0 --- Software Requirements Specification (SRS)

**Document ID:** MB2-SRS-001\
**Version:** 1.0 --- Initial Requirements Baseline\
**Status:** Draft for Business Owner and Technical Review\
**Prepared:** 20 December 2026\
**Related document:** `BRD.md`

------------------------------------------------------------------------

## Document Control

  -----------------------------------------------------------------------
  Field                               Value
  ----------------------------------- -----------------------------------
  Project                             Maharaja Brands 2.0

  Document                            Software Requirements Specification

  Version                             1.0

  Status                              Draft --- requires review

  Initial platform                    Responsive customer website and
                                      shop management portal

  Future platform                     Android and iOS applications

  Locale                              Initial launch in Udangudi and
                                      nearby villages, Tamil Nadu

  Currency                            INR
  -----------------------------------------------------------------------

This SRS translates the approved business requirements into software
behaviours. It does not authorize unapproved business policies. Items
marked **TBD** require a business or technical decision before the
affected feature is finalized.

------------------------------------------------------------------------

# 1. Introduction

## 1.1 Purpose

This document specifies the functional and non-functional requirements
for Maharaja Brands 2.0. It is intended for the business owner, product
analyst, designers, developers, testers, deployment engineers, and
future mobile-app team.

## 1.2 Product scope

The system consists of:

1.  Customer-facing responsive website.
2.  Shopkeeper/admin management portal.
3.  Backend services and persistent data store.
4.  Integrations for OTP, online payments, WhatsApp Business, image
    storage, and notifications.
5.  Shared business logic and APIs suitable for future Android/iOS
    clients.

The initial release is a website. The backend must not be tightly
coupled to browser-only behaviour.

## 1.3 Definitions

-   **Customer:** A person or business placing an order.
-   **Shop user:** An authorized family member or staff member using the
    management portal.
-   **Business owner:** Father; full operational authority.
-   **Order source:** Website, WhatsApp, phone call, or walk-in.
-   **Order snapshot:** A copy of relevant product, price, quantity,
    address, and charge data preserved for an order.
-   **Stock reservation:** Allocating available stock to an accepted
    order.
-   **OTP:** One-time code used to verify control of a phone number.
-   **TBD:** To be decided and approved.

## 1.4 References

-   `BRD.md` --- Maharaja Brands 2.0 Business Requirements Document.
-   Existing repository audit documents under `docs/project-audit/`, if
    present.
-   Existing source code and configuration, which must be inspected
    rather than assumed correct.

------------------------------------------------------------------------

# 2. Overall Description

## 2.1 Product perspective

The platform must provide a central backend for all customer and
shop-management channels.

The customer website and management portal must use authenticated APIs.
Future mobile applications and WhatsApp integration should reuse the
same core customer, catalogue, pricing, inventory, order, and payment
rules.

## 2.2 User classes

### Customer

-   Can register/sign in using phone OTP.
-   Can manage their own profile and saved addresses.
-   Can browse products and place orders.
-   Can view only their own order/payment information.
-   Can request cancellation or modification.

### Father --- Business owner

-   Full shop-management permissions.
-   Can manage products, prices, packaging, inventory, customers,
    orders, payments, reports, and authorized user access.
-   Can create orders for customers.
-   Can manually decide delivery charges.
-   Can review cancellation, return, and refund requests.

### Mother

-   Can manage orders.
-   Can update order statuses.
-   Can update inventory.
-   Other permissions are not included unless approved.

### Brother

-   Same operational permissions as father.
-   Whether this includes account/security administration must be
    confirmed.

## 2.3 Operating environment

-   Responsive modern web browsers on desktop and mobile.
-   Backend hosted in a production environment.
-   Persistent database.
-   External provider integrations for OTP, payment, WhatsApp, and image
    storage.
-   Initial use in India, with INR and phone-number handling appropriate
    for Indian numbers.

Exact browser support, hosting provider, database topology, and
deployment environment are technical decisions to be recorded in the
architecture document.

## 2.4 Constraints

-   Phone number is the primary customer identity key.
-   Customer access requires verification of phone-number ownership.
-   Wholesale packaging and pricing rules vary by product.
-   Existing order prices and addresses must remain stable after
    placement.
-   All order channels must feed one order-management system.
-   Initial delivery is personally handled by the father.
-   The initial service area is Udangudi and nearby villages.
-   Website is delivered before native mobile apps.

## 2.5 Assumptions and dependencies

-   Business owner supplies and approves product, price, packaging, and
    stock data.
-   OTP, payment, WhatsApp, and image services require valid provider
    accounts and credentials.
-   WhatsApp API access and use of the existing WhatsApp Business number
    must be verified.
-   Online payment gateway and payment modes must be reconfirmed before
    production.
-   Profit reports depend on cost-price and expense data.
-   Exact serviceable locations and operating hours remain TBD.

------------------------------------------------------------------------

# 3. Functional Requirements

Requirement priority: - **P0 --- Must have for safe initial launch** -
**P1 --- Important initial-release capability** - **P2 --- Later
enhancement / subject to final scope**

## 3.1 Authentication and Customer Identity

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-AUTH-001             P0                      The system shall allow
                                                  customers to enter a
                                                  phone number and
                                                  request an OTP.

  FR-AUTH-002             P0                      The system shall verify
                                                  the OTP on the server
                                                  before granting
                                                  authenticated customer
                                                  access.

  FR-AUTH-003             P0                      The system shall
                                                  normalize phone numbers
                                                  consistently and use
                                                  the verified normalized
                                                  number as the primary
                                                  customer matching key.

  FR-AUTH-004             P0                      The system shall
                                                  prevent unauthorized
                                                  access to a customer
                                                  account based only on
                                                  knowledge of the phone
                                                  number.

  FR-AUTH-005             P0                      The system shall allow
                                                  a customer to complete
                                                  and update their own
                                                  profile after
                                                  verification.

  FR-AUTH-006             P0                      The system shall allow
                                                  an authorized shop user
                                                  to create a basic
                                                  customer record using a
                                                  phone number and
                                                  available customer
                                                  details.

  FR-AUTH-007             P0                      A customer shall be
                                                  able to verify a
                                                  shop-created record
                                                  using the same phone
                                                  number and claim/access
                                                  the associated account.

  FR-AUTH-008             P0                      The system shall link
                                                  historical orders to
                                                  the verified customer
                                                  record when a safe
                                                  identity match is
                                                  established.

  FR-AUTH-009             P0                      The system shall
                                                  prevent duplicate
                                                  active customer
                                                  identities for the same
                                                  verified normalized
                                                  phone number, or
                                                  provide a controlled
                                                  reconciliation process.

  FR-AUTH-010             P0                      The system shall
                                                  provide a secure
                                                  process for changing a
                                                  customer's phone
                                                  number.

  FR-AUTH-011             P0                      OTPs shall expire and
                                                  shall be protected by
                                                  rate limits and abuse
                                                  controls.

  FR-AUTH-012             P0                      The system shall not
                                                  expose OTPs, passwords,
                                                  authentication secrets,
                                                  or provider credentials
                                                  to shop users or
                                                  customer clients.

  FR-AUTH-013             P0                      The system shall
                                                  provide logout and
                                                  session/token
                                                  revocation behaviour.

  FR-AUTH-014             P1                      The system may support
                                                  a customer's preferred
                                                  language setting.
  -----------------------------------------------------------------------

**TBD:** OTP provider, OTP expiry, resend limit, attempt limit, session
duration, and phone-number change recovery process.

## 3.2 Shop User Authentication and Authorization

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-RBAC-001             P0                      Each family/shop user
                                                  shall have an
                                                  individual login
                                                  account.

  FR-RBAC-002             P0                      The system shall
                                                  enforce server-side
                                                  role/permission checks
                                                  for management
                                                  operations.

  FR-RBAC-003             P0                      Father shall have full
                                                  shop operational
                                                  permissions.

  FR-RBAC-004             P0                      Mother shall be
                                                  permitted to manage
                                                  orders, update order
                                                  statuses, and update
                                                  inventory.

  FR-RBAC-005             P0                      Brother shall have the
                                                  same operational
                                                  permissions as father.

  FR-RBAC-006             P0                      The system shall record
                                                  the actor responsible
                                                  for important
                                                  management changes.

  FR-RBAC-007             P1                      Father shall be able to
                                                  manage authorized
                                                  shop-user access.

  FR-RBAC-008             P0                      Unauthorized users
                                                  shall not access
                                                  management routes or
                                                  data by changing
                                                  client-side state or
                                                  URL.
  -----------------------------------------------------------------------

The brother's ability to administer accounts/security settings and the
mother's access to reports, customer records, payments, and
returns/refunds are TBD. Do not grant these by assumption.

## 3.3 Product Catalogue

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-PROD-001             P0                      Authorized users shall
                                                  be able to create,
                                                  view, edit, activate,
                                                  deactivate, and archive
                                                  products according to
                                                  permissions.

  FR-PROD-002             P0                      Product records shall
                                                  support English and
                                                  Tamil names.

  FR-PROD-003             P1                      Product records may
                                                  support curated
                                                  Tanglish
                                                  names/descriptions.

  FR-PROD-004             P0                      Product records shall
                                                  support descriptions,
                                                  category, photos,
                                                  active status, and
                                                  availability.

  FR-PROD-005             P0                      A product shall support
                                                  a selling method:
                                                  fixed-pack,
                                                  loose-weight, or both.

  FR-PROD-006             P0                      A product shall support
                                                  one or more configured
                                                  packaging options.

  FR-PROD-007             P0                      Each packaging option
                                                  shall store its pack
                                                  weight/unit and
                                                  configured price.

  FR-PROD-008             P0                      The system shall
                                                  support
                                                  product-specific
                                                  pricing behaviour; it
                                                  shall not assume every
                                                  product uses one
                                                  universal pricing
                                                  formula.

  FR-PROD-009             P0                      Authorized users shall
                                                  be able to modify
                                                  product prices and
                                                  packaging options.

  FR-PROD-010             P0                      Product availability
                                                  and stock information
                                                  shall be reflected in
                                                  customer ordering.

  FR-PROD-011             P1                      The system should
                                                  support product search,
                                                  category filtering, and
                                                  sorting.

  FR-PROD-012             P0                      Product and price
                                                  changes shall be
                                                  auditable.
  -----------------------------------------------------------------------

**TBD:** SKU format, exact categories, image limits/formats, product
import process, and whether product-level cost price is included in the
first release.

## 3.4 Wholesale Quantity and Packaging

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-QTY-001              P0                      The cart shall
                                                  distinguish total
                                                  requested product
                                                  quantity from the
                                                  number and size of
                                                  packets used to fulfil
                                                  it.

  FR-QTY-002              P0                      For packaged products,
                                                  the customer shall be
                                                  able to choose an
                                                  available packaging
                                                  option.

  FR-QTY-003              P0                      The system shall
                                                  calculate the required
                                                  packet count for a
                                                  selected total quantity
                                                  when the quantity is
                                                  exactly divisible by
                                                  the selected pack size.

  FR-QTY-004              P0                      The system shall
                                                  validate that the sum
                                                  of packet weights
                                                  equals the requested
                                                  total quantity.

  FR-QTY-005              P0                      The system shall reject
                                                  invalid packet
                                                  combinations unless an
                                                  authorized shop user
                                                  changes the order
                                                  through a controlled
                                                  process.

  FR-QTY-006              P0                      The system shall
                                                  support configured
                                                  fixed-pack,
                                                  loose-weight, and mixed
                                                  product selling
                                                  methods.

  FR-QTY-007              P0                      The system shall apply
                                                  the configured price
                                                  for the selected
                                                  packaging
                                                  configuration.

  FR-QTY-008              P0                      The system shall not
                                                  assume that different
                                                  packaging
                                                  configurations for the
                                                  same total weight have
                                                  equal prices.

  FR-QTY-009              P1                      The system should show
                                                  total weight, packet
                                                  size, packet count,
                                                  unit/pack price, and
                                                  line total clearly.

  FR-QTY-010              P0                      No universal minimum
                                                  order value shall be
                                                  enforced at launch.

  FR-QTY-011              P0                      Product-level minimums
                                                  and increments, if
                                                  configured, shall be
                                                  validated.
  -----------------------------------------------------------------------

### Quantity calculation example

For a product configured with 50g and 100g packaging:

-   1,000g ÷ 50g = 20 packets.
-   1,000g ÷ 100g = 10 packets.

The example does not mean every product must offer these pack sizes. The
configured product catalogue is authoritative.

**TBD:** Supported precision for loose weights (e.g. 0.1kg, 0.25kg),
rounding rules, and whether mixed packet sizes in one line item are
allowed.

## 3.5 Cart and Checkout

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-CART-001             P0                      Customers shall be able
                                                  to add configured
                                                  products/packaging
                                                  options to a cart.

  FR-CART-002             P0                      Customers shall be able
                                                  to change quantities
                                                  and remove cart items.

  FR-CART-003             P0                      The system shall
                                                  validate current
                                                  product availability
                                                  and quantity rules at
                                                  checkout.

  FR-CART-004             P0                      The server shall
                                                  recalculate order line
                                                  totals, delivery
                                                  charge, and payable
                                                  amount; it shall not
                                                  trust client-supplied
                                                  totals.

  FR-CART-005             P0                      Customers shall be able
                                                  to select home delivery
                                                  or shop pickup.

  FR-CART-006             P0                      For delivery, customers
                                                  shall select a saved
                                                  address or enter a new
                                                  address.

  FR-CART-007             P0                      Customers shall be able
                                                  to enter a preferred
                                                  delivery date/time
                                                  where scheduling is
                                                  enabled.

  FR-CART-008             P0                      The applicable delivery
                                                  charge shall be shown
                                                  before final order
                                                  submission.

  FR-CART-009             P0                      The system shall
                                                  support order placement
                                                  at any time; fulfilment
                                                  availability is
                                                  governed by shop
                                                  operations.

  FR-CART-010             P0                      The system shall
                                                  preserve an order's
                                                  product, packaging,
                                                  quantity, price, and
                                                  address snapshots.

  FR-CART-011             P1                      Customers should be
                                                  able to reorder a
                                                  previous order after
                                                  current availability
                                                  and prices are
                                                  revalidated.
  -----------------------------------------------------------------------

## 3.6 Address Management

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-ADDR-001             P0                      Customer addresses
                                                  shall support recipient
                                                  name, phone,
                                                  village/locality,
                                                  street, address
                                                  details, landmark, and
                                                  PIN code.

  FR-ADDR-002             P0                      Customers shall be able
                                                  to create and edit
                                                  saved addresses.

  FR-ADDR-003             P0                      An order shall store an
                                                  immutable snapshot of
                                                  the delivery address
                                                  selected at placement.

  FR-ADDR-004             P0                      Editing a saved address
                                                  shall not alter an
                                                  existing order's
                                                  address snapshot.

  FR-ADDR-005             P0                      The system shall
                                                  validate serviceability
                                                  against configured
                                                  service areas when
                                                  service-area rules are
                                                  available.
  -----------------------------------------------------------------------

**TBD:** Exact serviceable villages/PIN codes, address field
requirements, and map/GPS support (not required in the current
baseline).

## 3.7 Order Management

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-ORD-001              P0                      The system shall
                                                  support order sources
                                                  `WEBSITE`, `WHATSAPP`,
                                                  `PHONE_CALL`, and
                                                  `WALK_IN`.

  FR-ORD-002              P0                      All orders shall be
                                                  visible in one
                                                  management interface.

  FR-ORD-003              P0                      Authorized shop users
                                                  shall be able to create
                                                  orders for phone-call
                                                  and walk-in customers.

  FR-ORD-004              P0                      A shop user shall be
                                                  able to find or create
                                                  a customer record using
                                                  the customer's phone
                                                  number.

  FR-ORD-005              P0                      Each order shall have a
                                                  unique, human-readable
                                                  order reference.

  FR-ORD-006              P0                      Each order shall store
                                                  customer, source,
                                                  items, quantities,
                                                  packaging, price
                                                  snapshots, fulfilment
                                                  method, charges,
                                                  address snapshot where
                                                  applicable, and
                                                  timestamps.

  FR-ORD-007              P0                      The father shall be
                                                  able to accept, reject,
                                                  or modify orders.

  FR-ORD-008              P0                      The system shall
                                                  support order notes and
                                                  record the author/time
                                                  of notes.

  FR-ORD-009              P0                      The system shall
                                                  distinguish order
                                                  status from payment
                                                  status.

  FR-ORD-010              P0                      The system shall
                                                  support separate
                                                  delivery and pickup
                                                  progress where
                                                  appropriate.

  FR-ORD-011              P0                      The system shall record
                                                  status changes with
                                                  actor and timestamp.

  FR-ORD-012              P0                      The system shall
                                                  prevent invalid state
                                                  transitions.

  FR-ORD-013              P0                      The system shall notify
                                                  relevant
                                                  users/customers after
                                                  configured state
                                                  changes.

  FR-ORD-014              P1                      The system should
                                                  support filtering by
                                                  date, order status,
                                                  payment status, source,
                                                  customer, and
                                                  fulfilment method.
  -----------------------------------------------------------------------

### Suggested order statuses

The implementation may use internal enum values, but it must provide
clear customer-facing labels.

-   `PLACED` --- order received.
-   `CONFIRMED` --- accepted by the shop.
-   `REJECTED` --- rejected by the shop.
-   `PREPARING` --- being prepared.
-   `READY_FOR_PICKUP` --- ready for customer collection.
-   `READY_FOR_DELIVERY` --- prepared for delivery.
-   `OUT_FOR_DELIVERY` --- father has taken the order for delivery.
-   `COMPLETED` --- delivered/collected.
-   `CANCELLATION_REQUESTED` --- customer requested cancellation.
-   `CANCELLED` --- cancellation completed.

The exact auto-accept/review behaviour and whether `PLACED` transitions
immediately to `CONFIRMED` are TBD. The system must not mark an order
completed merely because payment succeeded.

## 3.8 Order Modification and Cancellation

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-CHANGE-001           P0                      Before confirmation,
                                                  customers may edit an
                                                  order subject to
                                                  validation and
                                                  availability.

  FR-CHANGE-002           P0                      After confirmation,
                                                  customers shall submit
                                                  a modification request
                                                  for shop approval.

  FR-CHANGE-003           P0                      After preparation
                                                  starts, changes require
                                                  direct coordination and
                                                  shop approval.

  FR-CHANGE-004           P0                      Material price changes
                                                  shall be shown to the
                                                  customer and require
                                                  customer approval.

  FR-CHANGE-005           P0                      The system shall
                                                  preserve the previous
                                                  order values and record
                                                  approved changes.

  FR-CHANGE-006           P0                      Customers shall be able
                                                  to request cancellation
                                                  through the website.

  FR-CHANGE-007           P0                      Customers may also
                                                  request cancellation
                                                  through phone/WhatsApp;
                                                  an authorized shop user
                                                  records the request.

  FR-CHANGE-008           P0                      The father/authorized
                                                  user shall review and
                                                  process cancellation
                                                  requests.

  FR-CHANGE-009           P0                      Cancellation shall
                                                  trigger appropriate
                                                  stock reservation
                                                  release and
                                                  payment/refund
                                                  handling.

  FR-CHANGE-010           P0                      The system shall record
                                                  cancellation reason,
                                                  actor, decision, and
                                                  timestamp.
  -----------------------------------------------------------------------

**TBD:** Cancellation cut-off, cancellation after preparation/delivery
dispatch, and refund timeframes.

## 3.9 Inventory

  -----------------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------------
  FR-INV-001              P0                      The system shall track
                                                  inventory for configured
                                                  products/variants/packaging
                                                  units as appropriate.

  FR-INV-002              P0                      Authorized users shall be
                                                  able to make manual stock
                                                  adjustments.

  FR-INV-003              P0                      The system shall record stock
                                                  adjustments with actor,
                                                  timestamp, reason, and
                                                  quantity delta.

  FR-INV-004              P0                      Stock shall be reserved when
                                                  an order is accepted.

  FR-INV-005              P0                      Reserved stock shall be
                                                  released when an order is
                                                  cancelled or reservation is
                                                  otherwise validly reversed.

  FR-INV-006              P0                      Available stock shall account
                                                  for existing reservations.

  FR-INV-007              P0                      Concurrent orders shall not
                                                  reserve more stock than is
                                                  available.

  FR-INV-008              P0                      Order modification shall
                                                  adjust reservations
                                                  atomically and safely.

  FR-INV-009              P0                      The system shall distinguish
                                                  on-hand, reserved, and
                                                  available quantities.

  FR-INV-010              P1                      The system should support
                                                  configurable low-stock
                                                  thresholds and alerts.

  FR-INV-011              P0                      Inventory changes must be
                                                  auditable.
  -----------------------------------------------------------------------------

**TBD:** Inventory unit of measure, whether stock is tracked in loose
weight, packet units, or both, and the handling of damaged/expired
stock.

## 3.10 Payments

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-PAY-001              P0                      The system shall
                                                  support online payment
                                                  through the approved
                                                  payment gateway.

  FR-PAY-002              P0                      The system shall
                                                  support recording
                                                  payments collected
                                                  directly by the
                                                  father/authorized user.

  FR-PAY-003              P0                      Online payment status
                                                  shall be verified
                                                  server-side using
                                                  trusted provider
                                                  data/signatures.

  FR-PAY-004              P0                      A browser redirect or
                                                  customer-provided
                                                  screenshot alone shall
                                                  not be sufficient to
                                                  mark an online payment
                                                  paid.

  FR-PAY-005              P0                      Manual payment records
                                                  shall include method,
                                                  amount, actor,
                                                  timestamp, and
                                                  reference/evidence
                                                  where available.

  FR-PAY-006              P0                      The system shall keep
                                                  payment status separate
                                                  from order status.

  FR-PAY-007              P0                      The system shall
                                                  prevent duplicate
                                                  payment processing and
                                                  safely handle repeated
                                                  callbacks/webhooks.

  FR-PAY-008              P0                      Payment amounts shall
                                                  be calculated/validated
                                                  server-side from the
                                                  accepted order.

  FR-PAY-009              P0                      Payment and refund
                                                  changes shall be
                                                  auditable.

  FR-PAY-010              P1                      The system should
                                                  provide payment
                                                  reconciliation views.
  -----------------------------------------------------------------------

### Payment status candidates

`PENDING`, `PAID`, `FAILED`, `REFUND_PENDING`, `REFUNDED`,
`PARTIALLY_REFUNDED`.

Partial payments, credit, and split tender are TBD and must not be
enabled without approval.

### Provider

Razorpay was selected in prior project planning. Confirm current
account, product support, UPI/card/netbanking requirements, production
onboarding, and webhook configuration before production use.

## 3.11 Delivery and Pickup

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-FUL-001              P0                      The system shall
                                                  support home delivery
                                                  and shop pickup.

  FR-FUL-002              P0                      The father shall
                                                  personally handle
                                                  delivery in the initial
                                                  business model.

  FR-FUL-003              P0                      The father shall be
                                                  able to set a delivery
                                                  charge per order.

  FR-FUL-004              P0                      The final delivery
                                                  charge shall be visible
                                                  before customer
                                                  acceptance of the order
                                                  total.

  FR-FUL-005              P0                      Customers shall be able
                                                  to provide a preferred
                                                  delivery date/time.

  FR-FUL-006              P0                      The father shall be
                                                  able to adjust the
                                                  delivery schedule.

  FR-FUL-007              P0                      Delivery/pickup status
                                                  shall be reflected in
                                                  the order lifecycle.

  FR-FUL-008              P0                      The system shall
                                                  support the initial
                                                  Udangudi and
                                                  nearby-village service
                                                  area.

  FR-FUL-009              P1                      The system should allow
                                                  service-area
                                                  configuration without
                                                  code changes.
  -----------------------------------------------------------------------

**TBD:** Exact villages, PIN codes, operating hours, delivery slots,
pickup verification, and proof-of-delivery requirements.

## 3.12 WhatsApp Integration

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-WA-001               P0                      WhatsApp shall be
                                                  supported as a customer
                                                  communication and order
                                                  source.

  FR-WA-002               P1                      The solution should
                                                  support natural
                                                  conversational
                                                  ordering.

  FR-WA-003               P1                      The solution should
                                                  support product
                                                  catalogue browsing
                                                  through WhatsApp where
                                                  provider capabilities
                                                  permit.

  FR-WA-004               P1                      The solution should
                                                  support guided ordering
                                                  for product, quantity,
                                                  packaging, fulfilment,
                                                  address, and payment
                                                  selection.

  FR-WA-005               P0                      WhatsApp-originated
                                                  orders shall be
                                                  recorded in the central
                                                  order system.

  FR-WA-006               P0                      WhatsApp customer
                                                  identity shall be
                                                  matched using phone
                                                  number with safe
                                                  verification/linking
                                                  rules.

  FR-WA-007               P1                      The system should
                                                  provide human handoff
                                                  to the father.

  FR-WA-008               P1                      The system should send
                                                  relevant order
                                                  notifications through
                                                  WhatsApp where
                                                  permitted.

  FR-WA-009               P0                      The integration shall
                                                  comply with applicable
                                                  WhatsApp platform
                                                  rules, opt-in,
                                                  template, and messaging
                                                  restrictions.

  FR-WA-010               P0                      The integration method
                                                  shall be selected only
                                                  after confirming the
                                                  existing WhatsApp
                                                  Business account's API
                                                  eligibility and number
                                                  migration/coexistence
                                                  options.
  -----------------------------------------------------------------------

Do not assume that the WhatsApp Business mobile application itself
provides API/webhook access. Provider, pricing, templates, number
coexistence/migration, verification, and opt-in details are TBD.

## 3.13 Notifications

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-NOT-001              P0                      The system shall
                                                  support notifications
                                                  for order placement and
                                                  relevant order status
                                                  changes.

  FR-NOT-002              P0                      The system shall
                                                  support payment
                                                  verification/failure
                                                  notifications where
                                                  applicable.

  FR-NOT-003              P0                      The system shall
                                                  support cancellation
                                                  and modification
                                                  request/decision
                                                  notifications.

  FR-NOT-004              P0                      The system shall notify
                                                  the shop about new
                                                  orders and relevant
                                                  payment/order events.

  FR-NOT-005              P1                      WhatsApp shall be the
                                                  preferred customer
                                                  notification channel
                                                  where supported and
                                                  consented.

  FR-NOT-006              P1                      The system may support
                                                  SMS/email/website
                                                  notification fallback
                                                  as approved.

  FR-NOT-007              P0                      Notification delivery
                                                  failure shall not roll
                                                  back or corrupt the
                                                  underlying
                                                  order/payment
                                                  transaction.

  FR-NOT-008              P0                      Notification attempts
                                                  and delivery results
                                                  should be logged
                                                  without exposing
                                                  sensitive content.
  -----------------------------------------------------------------------

**TBD:** Channel priority/fallback, customer opt-in, message templates,
and notification retry policy.

## 3.14 Customer History and Management

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-CUST-001             P0                      Authorized shop users
                                                  shall be able to search
                                                  customers by phone
                                                  number and name.

  FR-CUST-002             P0                      The system shall show
                                                  business-relevant order
                                                  history according to
                                                  user permissions.

  FR-CUST-003             P0                      Customer history shall
                                                  include order dates,
                                                  products, quantities,
                                                  packaging, totals,
                                                  order status, and
                                                  payment status.

  FR-CUST-004             P1                      The system should
                                                  identify frequently
                                                  purchased products and
                                                  support repeat
                                                  ordering.

  FR-CUST-005             P0                      The system shall
                                                  support
                                                  customer-specific
                                                  business notes with
                                                  access controls.

  FR-CUST-006             P0                      Customer data shall not
                                                  be exposed to unrelated
                                                  customers or
                                                  unauthorized shop
                                                  users.

  FR-CUST-007             P0                      General analytics shall
                                                  avoid unnecessary
                                                  personal/sensitive
                                                  data.

  FR-CUST-008             P0                      Customer data access
                                                  and sensitive changes
                                                  shall be logged where
                                                  appropriate.
  -----------------------------------------------------------------------

## 3.15 Returns and Refunds

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-RET-001              P0                      The system shall allow
                                                  an authorized shop user
                                                  to record a
                                                  return/refund request.

  FR-RET-002              P0                      The father shall review
                                                  and decide each
                                                  request.

  FR-RET-003              P0                      The system shall record
                                                  request reason,
                                                  decision, amount,
                                                  status, actor, and
                                                  timestamps.

  FR-RET-004              P0                      Approved refunds shall
                                                  be linked to the
                                                  original order/payment.

  FR-RET-005              P0                      The system shall not
                                                  issue or mark a refund
                                                  completed without the
                                                  corresponding
                                                  payment/refund
                                                  evidence.
  -----------------------------------------------------------------------

Eligibility reasons, return window, refund methods, and processing times
are TBD.

## 3.16 Dashboard and Reporting

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-REP-001              P0                      The management
                                                  dashboard shall show
                                                  today's orders.

  FR-REP-002              P0                      The dashboard shall
                                                  show pending
                                                  confirmations/reviews
                                                  and orders being
                                                  prepared.

  FR-REP-003              P0                      The dashboard shall
                                                  show pending payments.

  FR-REP-004              P0                      The dashboard shall
                                                  show today's
                                                  sales/revenue with a
                                                  clear definition.

  FR-REP-005              P1                      The dashboard should
                                                  show low-stock
                                                  products.

  FR-REP-006              P1                      The dashboard should
                                                  show recent customers
                                                  and WhatsApp enquiries
                                                  where integration
                                                  supports them.

  FR-REP-007              P1                      The system should
                                                  provide daily, weekly,
                                                  and monthly sales
                                                  reports.

  FR-REP-008              P1                      The system should
                                                  provide product-wise
                                                  sales reports.

  FR-REP-009              P1                      The system should
                                                  provide inventory and
                                                  stock-movement reports.

  FR-REP-010              P1                      The system should
                                                  provide customer
                                                  purchase reports.

  FR-REP-011              P1                      The system should
                                                  provide payment
                                                  collection and
                                                  pending-balance reports
                                                  if a balance/credit
                                                  model is approved.

  FR-REP-012              P1                      The system should
                                                  report order
                                                  performance by source.

  FR-REP-013              P1                      Profit reports shall
                                                  only be presented as
                                                  reliable when
                                                  cost-price and expense
                                                  data are available and
                                                  validated.
  -----------------------------------------------------------------------

## 3.17 Localization

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  FR-I18N-001             P0                      Customer-facing core
                                                  flows shall support
                                                  English and Tamil.

  FR-I18N-002             P1                      The system should
                                                  support curated
                                                  Tanglish content for
                                                  selected product and
                                                  customer-facing text.

  FR-I18N-003             P0                      Language choice shall
                                                  not alter underlying
                                                  prices, quantities,
                                                  order IDs, or payment
                                                  values.

  FR-I18N-004             P0                      Transactional messages
                                                  shall use consistent,
                                                  understandable
                                                  terminology.

  FR-I18N-005             P1                      Shop users should be
                                                  able to maintain
                                                  translated product
                                                  content where
                                                  authorized.
  -----------------------------------------------------------------------

**TBD:** Default language, language switch behaviour, and who owns
translation review.

------------------------------------------------------------------------

# 4. Data Requirements

## 4.1 Core entities

The following are logical data concepts, not a finalized database
schema:

-   Customer.
-   Customer phone identity / verification.
-   Customer address.
-   Shop user.
-   Role and permission.
-   Product.
-   Product category.
-   Product image.
-   Product packaging option.
-   Product price configuration.
-   Inventory balance.
-   Inventory reservation.
-   Inventory movement/adjustment.
-   Order.
-   Order item.
-   Order item price/packaging snapshot.
-   Order address snapshot.
-   Order status history.
-   Order note.
-   Payment.
-   Payment verification/reconciliation record.
-   Refund/return request.
-   Notification.
-   WhatsApp conversation/message reference.
-   Audit event.
-   Expense and product cost records (if profit reporting is
    implemented).

## 4.2 Data integrity rules

1.  Every order must have a unique identifier.
2.  Every order must store its source.
3.  Every order item must preserve product name/identifier, selected
    packaging, quantity, price, and line total at placement.
4.  Every delivery order must preserve the selected address snapshot.
5.  Customer profile edits must not mutate old order snapshots.
6.  Payment records must reference the relevant order.
7.  Inventory reservations must reference the order and be idempotently
    released.
8.  Every sensitive shop action must record actor and timestamp.
9.  Phone numbers must be normalized consistently.
10. Monetary values must use safe decimal/integer minor-unit handling;
    floating-point arithmetic must not be used for authoritative money
    calculations.
11. Weight and quantity units must be explicit and consistent.
12. Deletion/archival must preserve financial and order-history
    integrity.

## 4.3 Retention and deletion

Data retention periods, account deletion behaviour, and financial record
retention are TBD and must be approved against applicable legal
requirements.

------------------------------------------------------------------------

# 5. External Interface Requirements

## 5.1 User interface

-   Responsive customer website for mobile and desktop.
-   Separate shop-management interface with clear operational
    priorities.
-   Clear product quantity, packet size, total weight, and price
    presentation.
-   Clear order and payment statuses.
-   Tamil and English support.
-   Accessible forms, validation messages, and confirmation states.
-   No misleading success state before the server confirms an operation.

## 5.2 API interface

-   Customer and management interfaces shall communicate with backend
    APIs.
-   Server-side authorization and validation are mandatory.
-   API responses must distinguish validation errors, authorization
    errors, unavailable stock, payment failures, and system errors.
-   APIs should be versionable to support future mobile applications.
-   Idempotency must be used for payment callbacks, order submissions
    where appropriate, stock reservation/release, and other retry-prone
    operations.

## 5.3 Payment interface

-   Integrate the approved gateway through server-side order creation
    and verification.
-   Verify webhook signatures.
-   Handle duplicate/out-of-order callbacks safely.
-   Never expose secret keys to browser/mobile clients.
-   Reconcile provider payment status with internal payment records.

## 5.4 WhatsApp interface

-   Use an approved WhatsApp Business Platform/API provider.
-   Handle inbound messages/webhooks securely.
-   Validate webhook authenticity where supported.
-   Maintain message/conversation references needed for order support.
-   Respect opt-in and template policies.
-   Support human handoff.
-   Do not scrape or automate the consumer WhatsApp interface.

## 5.5 OTP and image storage interfaces

-   OTP provider must support reliable delivery to intended customer
    numbers.
-   Image storage must support secure upload, access control, size/type
    validation, and delivery optimization.
-   Provider credentials must be stored server-side.

------------------------------------------------------------------------

# 6. Non-Functional Requirements

The following are target requirements. Exact numeric service-level
targets should be agreed before production.

## 6.1 Security

  -----------------------------------------------------------------------
  ID                                  Requirement
  ----------------------------------- -----------------------------------
  NFR-SEC-001                         All production traffic shall use
                                      HTTPS.

  NFR-SEC-002                         Authentication secrets, OTPs,
                                      payment secrets, and API
                                      credentials shall not be logged or
                                      exposed to clients.

  NFR-SEC-003                         Management and customer
                                      authorization shall be enforced
                                      server-side on every protected
                                      operation.

  NFR-SEC-004                         Customer users shall only access
                                      their own profile, addresses,
                                      orders, and payment information.

  NFR-SEC-005                         The system shall apply rate limits
                                      and abuse controls to
                                      authentication, OTP, checkout, and
                                      messaging endpoints.

  NFR-SEC-006                         Inputs shall be validated and
                                      safely handled to prevent
                                      injection, mass assignment, and
                                      malformed requests.

  NFR-SEC-007                         Payment webhook signatures and
                                      provider responses shall be
                                      verified.

  NFR-SEC-008                         Sensitive management actions shall
                                      be auditable.

  NFR-SEC-009                         Secrets shall be managed through
                                      secure environment/secret
                                      management, not committed to source
                                      control.

  NFR-SEC-010                         The system shall follow
                                      least-privilege access principles.

  NFR-SEC-011                         Sensitive customer data shall be
                                      minimized in logs, analytics, and
                                      notifications.

  NFR-SEC-012                         Security dependencies and
                                      deployment configuration shall be
                                      reviewed before production.
  -----------------------------------------------------------------------

## 6.2 Reliability and data consistency

  -----------------------------------------------------------------------
  ID                                  Requirement
  ----------------------------------- -----------------------------------
  NFR-REL-001                         Order placement shall not create
                                      duplicate orders because of
                                      repeated requests/retries.

  NFR-REL-002                         Inventory reservation and release
                                      shall be atomic and safe under
                                      concurrent orders.

  NFR-REL-003                         Payment callback processing shall
                                      be idempotent.

  NFR-REL-004                         Order, payment, and inventory state
                                      changes shall remain consistent or
                                      be recoverable through explicit
                                      reconciliation.

  NFR-REL-005                         Notification failures shall not
                                      corrupt core business transactions.

  NFR-REL-006                         The system shall provide useful
                                      error handling and operational logs
                                      without leaking secrets.

  NFR-REL-007                         Backups and restore procedures
                                      shall be defined and tested before
                                      production.
  -----------------------------------------------------------------------

## 6.3 Performance

-   Customer catalogue and checkout interactions should remain
    responsive on typical mobile networks in the initial service area.
-   Images should be optimized and loaded efficiently.
-   Product listing and order history should support pagination or
    equivalent bounded retrieval.
-   Search/filter operations should avoid loading the entire catalogue
    unnecessarily.
-   Numeric performance targets (response times, concurrent users,
    catalogue size) are TBD and must be established using expected
    business volume.

## 6.4 Usability

-   The customer flow should be simple for users with varying levels of
    digital familiarity.
-   The management portal should minimize the steps required to record a
    phone or walk-in order.
-   High-frequency tasks should be prominent: new orders, pending
    actions, stock updates, and payment updates.
-   Forms should use clear Tamil/English labels and validation messages.
-   Shop users should be able to use the portal on common mobile and
    desktop devices.

## 6.5 Maintainability and extensibility

-   Business logic shall be separated from presentation code.
-   APIs shall be reusable by future mobile clients.
-   Order, payment, pricing, and inventory rules shall be centralized
    and tested.
-   Shared types/constants may be reused across clients where
    appropriate.
-   Configuration shall be externalized where environment-specific.
-   Code changes shall be accompanied by relevant automated tests.

## 6.6 Compatibility

-   Support current stable versions of major browsers used on Android
    and desktop, subject to a finalized browser support matrix.
-   Layouts shall adapt to mobile, tablet, and desktop screen sizes.
-   Future mobile clients shall use the same backend contracts where
    possible.

## 6.7 Localization

-   Support Tamil and English user-facing content.
-   Support Tanglish where curated.
-   Store dates/times consistently and display them in the business's
    configured local timezone (initially Asia/Kolkata).
-   Display currency in INR.
-   Avoid hardcoded user-facing strings that prevent translation.

## 6.8 Privacy and compliance

-   Collect only data necessary for customer accounts, fulfilment,
    payment, support, and legal/business records.
-   Provide clear privacy notice and terms before launch.
-   Define consent and opt-in for WhatsApp/SMS notifications.
-   Define data retention, deletion, and access policies.
-   Assess applicable Indian privacy, consumer, tax, payment, and
    messaging requirements with qualified advisors/providers before
    production.
-   Do not treat this SRS as legal advice or a completed compliance
    assessment.

------------------------------------------------------------------------

# 7. Business Rules

  -----------------------------------------------------------------------
  ID                                  Rule
  ----------------------------------- -----------------------------------
  BR-001                              Verified normalized phone number is
                                      the primary customer identity key.

  BR-002                              A customer must verify phone
                                      ownership before accessing account
                                      history.

  BR-003                              Shop-created customer records can
                                      be claimed only after phone
                                      verification.

  BR-004                              All order sources feed one central
                                      order system.

  BR-005                              Order source must be recorded as
                                      WEBSITE, WHATSAPP, PHONE_CALL, or
                                      WALK_IN.

  BR-006                              The business is wholesale-oriented;
                                      packet and total quantity rules
                                      must be enforced.

  BR-007                              Product packaging and price are
                                      configurable per product.

  BR-008                              No universal minimum order value is
                                      enforced initially.

  BR-009                              Father decides delivery charge per
                                      order.

  BR-010                              Customers may choose delivery or
                                      pickup.

  BR-011                              Order placement is available at any
                                      time; fulfilment follows shop
                                      availability.

  BR-012                              Existing orders retain their price
                                      snapshot after product price
                                      changes.

  BR-013                              Material price changes to an
                                      existing order require customer
                                      approval.

  BR-014                              Saved address changes do not alter
                                      existing order address snapshots.

  BR-015                              Stock is reserved when an order is
                                      accepted and released on valid
                                      cancellation.

  BR-016                              Customers may edit before
                                      confirmation; later changes require
                                      shop approval.

  BR-017                              Cancellation can be requested
                                      online or through phone/WhatsApp.

  BR-018                              Father decides return/refund
                                      requests.

  BR-019                              Payment status is separate from
                                      order status.

  BR-020                              Online payments require trusted
                                      server-side verification.

  BR-021                              Directly collected payments can be
                                      recorded by authorized users.

  BR-022                              Father personally handles delivery
                                      at initial launch.

  BR-023                              Father can add order notes.

  BR-024                              Father, mother, and brother use
                                      separate accounts with distinct
                                      permissions.

  BR-025                              Customer information is restricted
                                      to business need and authorized
                                      roles.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 8. State Models

## 8.1 Order state model

Proposed states:

-   `PLACED`
-   `CONFIRMED`
-   `REJECTED`
-   `PREPARING`
-   `READY_FOR_PICKUP`
-   `READY_FOR_DELIVERY`
-   `OUT_FOR_DELIVERY`
-   `COMPLETED`
-   `CANCELLATION_REQUESTED`
-   `CANCELLED`

The system shall validate allowed transitions. Exact auto-accept/review
timing and cancellation transitions require business-owner approval.

Suggested paths:

**Delivery:**
`PLACED → CONFIRMED → PREPARING → READY_FOR_DELIVERY → OUT_FOR_DELIVERY → COMPLETED`

**Pickup:**
`PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP → COMPLETED`

Exceptional transitions such as rejection and cancellation must be
supported without allowing invalid status changes.

## 8.2 Payment state model

Proposed states:

-   `PENDING`
-   `PAID`
-   `FAILED`
-   `REFUND_PENDING`
-   `REFUNDED`
-   `PARTIALLY_REFUNDED`

Partial payments are not approved and should not be implemented without
a decision.

## 8.3 Inventory state concepts

For each tracked inventory unit:

-   On-hand quantity.
-   Reserved quantity.
-   Available quantity = on-hand quantity − reserved quantity.

The system must prevent negative available stock and prevent double
reservation/release.

------------------------------------------------------------------------

# 9. Validation and Calculation Requirements

## 9.1 Packaging validation

For each order line:

-   Requested total quantity must use a defined unit.
-   Selected pack size must exist and be active for the product.
-   Packet count must be a valid integer where whole packets are
    required.
-   Sum of selected packet weights must equal requested total weight.
-   Product-specific minimums/increments must be enforced if configured.
-   Price must be derived from the configured pricing rule on the
    server.

## 9.2 Monetary calculations

-   Use integer minor units (e.g. paise) or a safe decimal
    representation.
-   Do not use binary floating-point for authoritative financial
    calculations.
-   Store line amount, delivery charge, discounts (if enabled), and
    final total with explicit currency.
-   Recalculate on the server at order creation and modification.
-   Preserve the accepted price snapshot.
-   Require customer approval for material price changes.

## 9.3 Inventory calculations

-   Available = on-hand − reserved.
-   Reservation must check availability and update atomically.
-   Cancellation must release only the reservation belonging to that
    order.
-   Repeated cancellation/release requests must not release stock twice.
-   Order edits must apply only the net reservation change.

## 9.4 Address validation

-   Require the approved address fields for delivery.
-   Validate PIN code format.
-   Serviceability must be checked against configured coverage when
    available.
-   Preserve an immutable order address snapshot.

------------------------------------------------------------------------

# 10. Audit and Observability

The system should record, at minimum, the actor, action, target record,
timestamp, and relevant before/after values for sensitive actions,
including:

-   Product and price changes.
-   Inventory adjustments and reservations.
-   Order creation and status changes.
-   Order modifications and cancellation decisions.
-   Payment verification/manual updates.
-   Refund decisions.
-   User and permission changes.
-   Customer account linking and phone-number changes.

Logs must not contain OTPs, passwords, payment secrets, full card data,
or unnecessary sensitive customer details.

Operational monitoring should cover API failures, payment webhook
errors, OTP delivery failures, WhatsApp webhook failures, background job
failures, and backup status.

------------------------------------------------------------------------

# 11. Error Handling

The system shall provide actionable and non-sensitive messages for:

-   Invalid or expired OTP.
-   Too many OTP attempts.
-   Duplicate or conflicting customer record.
-   Product unavailable.
-   Invalid pack size or quantity.
-   Insufficient stock.
-   Price changed before checkout.
-   Invalid or unserviceable delivery address.
-   Payment pending/failed.
-   Duplicate payment callback.
-   Order modification not permitted in current state.
-   Cancellation not permitted or requiring review.
-   Unauthorized action.
-   External provider unavailable.

The user interface must not show a successful order/payment state until
the backend confirms the relevant result.

------------------------------------------------------------------------

# 12. Testing Requirements

## 12.1 Unit tests

Test:

-   Phone normalization and customer matching.
-   Role/permission checks.
-   Packaging conversion and validation.
-   Product-specific pricing calculations.
-   Order price snapshots.
-   Address snapshots.
-   Order state transitions.
-   Payment state transitions.
-   Inventory available/reserved calculations.
-   Stock reservation, release, and modification.
-   Delivery charge calculation and validation.
-   Report calculations.

## 12.2 Integration tests

Test:

-   OTP request and verification with provider mocks.
-   Shop-created customer claiming an account.
-   Customer checkout and order creation.
-   Phone/walk-in order creation by shop user.
-   Payment provider order creation, webhook verification, retries, and
    reconciliation.
-   Inventory reservation with concurrent order attempts.
-   Cancellation and reservation release.
-   Notification and WhatsApp webhook processing.
-   RBAC enforcement on every protected management endpoint.

## 12.3 End-to-end tests

Minimum scenarios:

1.  New customer self-registers and places an order.
2.  Shop creates a customer/order; customer later verifies the same
    phone and sees the linked order.
3.  Customer orders 1kg using 20 × 50g packs.
4.  Customer orders 1kg using 10 × 100g packs.
5.  Invalid packaging combinations are rejected.
6.  Father changes a product price; an older order retains its original
    price.
7.  Customer changes a saved address; an existing order retains its
    original delivery address.
8.  Father creates a phone-call order.
9.  Father creates a walk-in order.
10. Website and WhatsApp orders appear in one management view.
11. Online payment is verified using provider evidence.
12. Direct payment is recorded with actor and reference.
13. Concurrent orders cannot oversell reserved inventory.
14. Cancellation releases stock exactly once.
15. Mother can update order status and inventory but cannot perform
    unauthorized actions.
16. Brother and father have their approved access.
17. Customer A cannot access Customer B's profile/orders.
18. Customer requests a modification after confirmation and father
    approves/rejects it.
19. Customer requests cancellation online and through phone/WhatsApp.
20. Notification failure does not corrupt order status.
21. Reports reconcile with source records.

## 12.4 Security tests

-   Authentication bypass.
-   Broken object-level authorization.
-   Role escalation.
-   OTP brute force and resend abuse.
-   Mass assignment.
-   Injection and malformed input.
-   Payment amount tampering.
-   Webhook signature failure.
-   Duplicate/replayed webhook.
-   Sensitive data exposure in API responses and logs.
-   Secret leakage in build output or source control.
-   Rate-limit bypass.

------------------------------------------------------------------------

# 13. Acceptance Criteria

The initial release is acceptable only when:

1.  P0 functional requirements are implemented and tested.
2.  Critical/high security findings are resolved.
3.  Customer identity and shop-assisted account linking work safely.
4.  Wholesale packaging and pricing validation works for configured
    products.
5.  Order price and address snapshots remain unchanged after
    profile/catalogue edits.
6.  All four order sources are supported or explicitly staged with a
    documented release decision.
7.  Inventory reservation is concurrency-safe and cancellation-safe.
8.  Payment verification is server-side and auditable.
9.  Role permissions are enforced by the backend.
10. Delivery/pickup and manual delivery charge workflows work.
11. Core customer flows are available in Tamil and English.
12. WhatsApp integration has passed provider and end-to-end validation
    before being represented as production-ready.
13. Backup and restore have been tested.
14. Production deployment, monitoring, and incident ownership are
    documented.
15. Business owner signs off the actual product catalogue, prices,
    service area, policies, and launch checklist.

------------------------------------------------------------------------

# 14. Traceability

The implementation team shall maintain a traceability matrix linking:

-   BRD business objective / rule.
-   SRS requirement ID.
-   API endpoint or UI workflow.
-   Database entity/field.
-   Automated test.
-   Release status.
-   Evidence of validation.

No requirement should be marked complete merely because a file,
component, route, or database model exists. It must be demonstrated to
work end-to-end.

------------------------------------------------------------------------

# 15. TBD Register

  ------------------------------------------------------------------------
  ID                      Decision required        Owner
  ----------------------- ------------------------ -----------------------
  TBD-001                 Exact serviceable        Business owner
                          villages and PIN codes   

  TBD-002                 Shop opening hours and   Business owner
                          fulfilment windows       

  TBD-003                 Product catalogue, SKU,  Business owner
                          category, pack sizes,    
                          prices, and stock units  

  TBD-004                 Loose-weight precision   Business owner
                          and mixed-pack rules     

  TBD-005                 Product cost price and   Business owner
                          expense data for profit  
                          reports                  

  TBD-006                 Mother's additional      Business owner
                          permissions              

  TBD-007                 Brother's                Business owner
                          account/security         
                          administration           
                          permissions              

  TBD-008                 Accepted direct payment  Business owner
                          methods                  

  TBD-009                 Partial payments/credit  Business owner
                          policy                   

  TBD-010                 Auto-accept versus       Business owner
                          review timing            

  TBD-011                 Pickup verification and  Business owner
                          collection confirmation  

  TBD-012                 Cancellation cut-off and Business owner
                          refund timelines         

  TBD-013                 Return/refund            Business owner
                          eligibility policy       

  TBD-014                 WhatsApp API provider,   Business owner +
                          number                   technical team
                          coexistence/migration,   
                          templates, opt-in, and   
                          budget                   

  TBD-015                 OTP provider, limits,    Technical team
                          expiry, and recovery     
                          process                  

  TBD-016                 Notification channels    Business owner
                          and fallback             

  TBD-017                 Delivery slots and       Business owner
                          rescheduling rules       

  TBD-018                 Customer categories and  Business owner
                          differentiated pricing   

  TBD-019                 Default language and     Business owner
                          translation ownership    

  TBD-020                 Hosting, domain, backup, Business owner +
                          support, and operating   technical team
                          responsibilities         

  TBD-021                 Privacy notice, terms,   Business owner
                          retention, and           
                          legal/compliance review  

  TBD-022                 Launch budget, timeline, Business owner
                          and success targets      
  ------------------------------------------------------------------------

------------------------------------------------------------------------

# 16. Change Management

Any requirement change must include:

-   Requirement ID.
-   Current requirement.
-   Proposed change.
-   Business reason.
-   Impact on workflows, API, data, UI, integrations, security, and
    tests.
-   Approval from the business owner.
-   Document version and date.

Developers and coding agents must not silently reinterpret business
rules.

------------------------------------------------------------------------

**End of SRS --- Version 1.0**
