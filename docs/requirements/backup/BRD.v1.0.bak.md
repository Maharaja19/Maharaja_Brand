# Maharaja Brands 2.0 --- Business Requirements Document (BRD)

**Document ID:** MB2-BRD-001\
**Version:** 1.0 --- Initial Requirements Baseline\
**Status:** Draft for Business Owner Validation\
**Prepared:** 20 December 2026\
**Business:** Maharaja Brands\
**Initial service area:** Udangudi and nearby villages, Tamil Nadu,
India\
**Currency:** Indian Rupee (INR)\
**Primary business model:** Wholesale grocery and spices

------------------------------------------------------------------------

## Document Control

  -----------------------------------------------------------------------
  Field                               Value
  ----------------------------------- -----------------------------------
  Project name                        Maharaja Brands 2.0

  Document                            Business Requirements Document

  Version                             1.0

  Status                              Draft --- requires business-owner
                                      review

  Primary business owner              Shop owner (father)

  Initial delivery platform           Responsive website

  Future delivery platform            Android and iOS applications

  Primary language experience         Tamil and English, including
                                      curated Tanglish content

  Initial geography                   Udangudi and nearby villages
  -----------------------------------------------------------------------

### Approval

This document records decisions gathered during requirements discovery.
It is not considered formally approved for production until the business
owner reviews the open items and signs off.

  Role                     Name              Approval / Date
  ------------------------ ----------------- -----------------
  Business owner           To be confirmed   Pending
  Project representative   To be confirmed   Pending

------------------------------------------------------------------------

# 1. Executive Summary

Maharaja Brands 2.0 will be a digital commerce and shop-management
platform for a wholesale grocery and spices business operating in
Udangudi, Tamil Nadu.

The platform must support two connected experiences:

1.  **Customer experience:** Customers browse products, place wholesale
    orders, communicate with the shop, pay, and track orders.
2.  **Shop management experience:** Authorized family members manage
    products, prices, inventory, customers, orders, payments, delivery,
    and business reports.

Orders may originate from the website, WhatsApp, phone calls, or
customers visiting the physical shop. All orders must be managed through
one central system and associated with a customer record wherever
customer details are available.

The initial release will be a responsive website. The backend and
business logic should be designed so that Android and iOS applications
can be developed later without rebuilding the core commerce system.

The shop is a **wholesale business**. Ordering and packaging rules must
therefore support bulk quantities, multiple packet sizes, and
product-specific pricing. The system must not assume that every product
is sold as a single retail packet.

------------------------------------------------------------------------

# 2. Business Background

## 2.1 Current business context

Maharaja Brands operates as a physical wholesale grocery and spices
shop. Customers may interact with the business through in-person visits,
phone calls, and digital channels.

The business wants to digitize its operations while retaining the
flexibility of a shopkeeper-managed wholesale business.

## 2.2 Business problems to address

The platform is intended to reduce or address the following operational
problems:

-   Product details, prices, and availability need a central digital
    catalogue.
-   Orders arriving through different channels need to be recorded in
    one system.
-   The shop needs a reliable customer purchase history.
-   The shopkeeper needs to track payment collection and verification.
-   Stock reservation and inventory changes need to be managed
    consistently.
-   Customers need a convenient way to browse, order, and track
    purchases.
-   Family members need individual accounts with appropriate
    permissions.
-   The shop needs sales, inventory, customer, and payment reports.

These are project objectives; the actual current-state process should be
confirmed with the business owner during process validation.

------------------------------------------------------------------------

# 3. Business Objectives

  -----------------------------------------------------------------------
  ID                      Objective               Expected business
                                                  outcome
  ----------------------- ----------------------- -----------------------
  BO-01                   Digitize shop           Manage products,
                          operations              prices, inventory,
                                                  customers, orders, and
                                                  payments centrally

  BO-02                   Enable online wholesale Allow customers to
                          ordering                browse and order
                                                  through a website

  BO-03                   Support multiple order  Record website,
                          channels                WhatsApp, phone-call,
                                                  and walk-in orders in
                                                  one system

  BO-04                   Establish unified       Link customer activity
                          customer identity       to a verified
                                                  phone-number-based
                                                  account

  BO-05                   Improve customer        Maintain order history
                          retention               and enable repeat
                                                  ordering

  BO-06                   Improve operational     Provide order, stock,
                          visibility              payment, and sales
                                                  dashboards

  BO-07                   Support local delivery  Serve Udangudi and
                          and pickup              nearby villages through
                                                  delivery or shop pickup

  BO-08                   Prepare for expansion   Enable future mobile
                                                  apps and potential
                                                  expansion of service
                                                  areas
  -----------------------------------------------------------------------

### 3.1 First-release success measures

The following measures are proposed and must be assigned targets by the
business owner:

-   Percentage of shop orders recorded in the system.
-   Number of active customer accounts.
-   Number and value of orders by source.
-   Order processing time.
-   Payment reconciliation accuracy.
-   Inventory accuracy.
-   Repeat customer rate.
-   Number of orders successfully delivered or collected.
-   Customer support response and resolution time.

No numerical target has been approved yet.

------------------------------------------------------------------------

# 4. Scope

## 4.1 In scope --- Initial website release

### Customer-facing website

-   Browse the product catalogue.
-   Search and filter products.
-   View product photos, descriptions, packaging options, prices, and
    availability.
-   Register or sign in using a phone number and OTP.
-   Complete and update a customer profile.
-   Maintain saved delivery addresses.
-   Add products and quantities to a cart.
-   Select total required quantity and packaging preference where
    supported.
-   Choose home delivery or shop pickup.
-   Select a preferred delivery date/time where available.
-   Place orders and view order status.
-   View relevant order and payment history.
-   Request order cancellation or modification.
-   Contact the shop.
-   Use Tamil or English; curated Tanglish may be offered for selected
    content.

### Shopkeeper / management portal

-   Individual staff/family accounts.
-   Role-based access.
-   Product, category, photo, price, and packaging management.
-   Inventory management and manual stock adjustments.
-   Customer record management.
-   Create orders for phone-call and walk-in customers.
-   Manage orders from all channels.
-   Confirm, reject, or modify orders within defined controls.
-   Record and verify payments.
-   Manage delivery and pickup status.
-   Add internal/order notes.
-   Review cancellation, return, and refund requests.
-   View customer purchase history for business purposes.
-   View sales, product, inventory, payment, customer, and order-source
    reports.
-   Manage authorized user access.

### Integrations and supporting capabilities

-   Online payment gateway integration. Razorpay was selected in earlier
    project planning and must be revalidated before production.
-   WhatsApp Business communication and ordering integration. Existing
    business account is intended as the starting point; technical
    eligibility and migration constraints must be assessed.
-   OTP delivery provider, to be selected and configured.
-   Product image storage, to be selected/configured.
-   Notifications for relevant order and payment events.

## 4.2 Future scope

-   Android application.
-   iOS application.
-   Push notifications.
-   Additional service areas beyond Udangudi and nearby villages.
-   More advanced WhatsApp automation and conversational ordering.
-   Additional delivery staff or delivery partner workflows if the
    business model changes.
-   Advanced analytics and forecasting, subject to reliable data
    availability.

## 4.3 Out of scope unless separately approved

-   A public multi-vendor marketplace.
-   Third-party seller onboarding.
-   Nationwide delivery at initial launch.
-   Automated fleet/driver tracking.
-   Customer credit/loan management.
-   Automated accounting or tax filing.
-   Automatic product price changes without shopkeeper authorization.
-   AI making final decisions about refunds, payment verification, or
    order rejection.

------------------------------------------------------------------------

# 5. Stakeholders and User Groups

  -----------------------------------------------------------------------
  Stakeholder                         Responsibility / interest
  ----------------------------------- -----------------------------------
  Father / business owner             Full shop control and business
                                      decisions

  Mother                              Order processing, order-status
                                      updates, and inventory updates

  Brother                             Same access level as father

  Customers                           Browse, order, pay, communicate,
                                      and track purchases

  Website administrator / technical   Maintain and support the platform;
  operator                            access must be separately
                                      authorized

  Payment provider                    Process and report online payment
                                      transactions

  WhatsApp provider/platform          Support business messaging and
                                      approved WhatsApp workflows

  OTP/SMS provider                    Deliver verification codes
  -----------------------------------------------------------------------

The father, mother, and brother must use separate accounts. Shared
credentials are not acceptable.

------------------------------------------------------------------------

# 6. Business User Roles and Permissions

## 6.1 Family / shop accounts

  ----------------------------------------------------------------------------
  Capability                      Father             Mother            Brother
  ------------------- ------------------ ------------------ ------------------
  View dashboard and                 Yes                Yes                Yes
  orders                                                    

  Create orders                      Yes                Yes                Yes

  Update order status                Yes                Yes                Yes

  Add order notes                    Yes                Yes                Yes

  Manage products                    Yes    Not included in                Yes
                                           current approved 
                                                      scope 

  Change product                     Yes    Not included in                Yes
  prices                                   current approved 
                                                      scope 

  Manage                             Yes    Not included in                Yes
  packaging/pricing                        current approved 
  rules                                               scope 

  Update inventory                   Yes                Yes                Yes

  Manage customer                    Yes    Not included in                Yes
  records                                  current approved 
                                                      scope 

  Verify/record                      Yes    Not included in                Yes
  payments                                 current approved 
                                                      scope 

  Approve                            Yes    Not included in                Yes
  returns/refunds                          current approved 
                                                      scope 

  View business                      Yes    To be confirmed                Yes
  reports                                                   

  Manage family/staff                Yes                 No    To be confirmed
  accounts and                                              
  permissions                                               
  ----------------------------------------------------------------------------

**Important:** The phrase "Brother: same as father" means the brother
has the same operational permissions as the father. Whether the brother
can manage user access or security settings must be explicitly
confirmed.

Mother's permissions are limited to the capabilities explicitly listed
above unless the business owner approves additional permissions.

## 6.2 Customer account

Customers can:

-   Register themselves using phone number and OTP.
-   Be added as a customer record by the shop.
-   Verify their phone number to claim/access their customer account.
-   Complete and update their own profile.
-   Maintain saved addresses.
-   Browse products and place orders.
-   View only their own orders and relevant payment/order details.
-   Track orders.
-   Request cancellation or modification.
-   Contact the shop.

A shop-created customer record is not the same as an authenticated
customer account. The customer must verify control of the phone number
before accessing account information.

------------------------------------------------------------------------

# 7. Customer Identity and Onboarding

## 7.1 Phone number as the primary customer identifier

The customer's verified phone number is the primary identity key for
customer matching and account linking.

The implementation must:

-   Normalize phone numbers consistently, including country code.
-   Enforce uniqueness for the normalized phone number where applicable.
-   Avoid creating duplicate customer accounts for the same verified
    phone number.
-   Handle phone-number changes through a secure verification process.
-   Avoid exposing customer information based only on knowledge of a
    phone number.

## 7.2 Self-registration

1.  Customer opens the website.
2.  Customer enters a phone number.
3.  Customer verifies the number using OTP.
4.  Customer completes the required profile.
5.  Customer can browse and order.
6.  The system links future orders to the same customer identity.

## 7.3 Shop-assisted customer creation

1.  Customer contacts the shop or visits in person.
2.  An authorized shop user searches for the phone number.
3.  If no customer record exists, the shop user creates a basic customer
    record.
4.  The shop user records an order if required.
5.  The customer receives the website link from the shop.
6.  Customer verifies the same phone number using OTP.
7.  Customer completes their profile and accesses permitted account
    information.

The shop must not create, know, or store a customer's OTP or password.

## 7.4 Customer profile fields

The exact mandatory profile fields are to be finalized. Candidate fields
include:

-   Name.
-   Verified phone number.
-   Optional email.
-   Saved addresses.
-   Preferred language.
-   Customer/business category where applicable.

Do not collect unnecessary personal information.

------------------------------------------------------------------------

# 8. Product and Wholesale Business Rules

## 8.1 Product catalogue

The catalogue must support all products currently sold by the physical
shop. The exact product list, categories, SKUs, images, and prices must
be supplied and validated by the business owner.

Authorized users must be able to manage:

-   Product name in English.
-   Product name in Tamil.
-   Product description in supported languages.
-   Product images.
-   Category.
-   Active/inactive status.
-   Availability.
-   Selling method.
-   Packaging options.
-   Prices.
-   Minimum order quantity and quantity increments where applicable.
-   Stock quantity and stock unit.
-   Product-specific pricing rules.

## 8.2 Selling methods

Each product may be configured as:

-   Fixed-pack only.
-   Loose-weight only.
-   Both fixed-pack and loose-weight.

## 8.3 Wholesale packaging rule

The customer may request a total quantity and choose how the total is
divided into packets.

Example for a 1 kg order:

  Selected packet size     Number of packets   Total weight
  ---------------------- ------------------- --------------
  50g                                     20            1kg
  100g                                    10            1kg
  250g                                     4            1kg
  500g                                     2            1kg
  1kg                                      1            1kg

This table is an illustration of quantity conversion, not an approved
catalogue of available pack sizes. Each product's actual available pack
sizes must be configured by the shop.

The system must validate that the sum of packet weights equals the
requested total quantity. It must prevent invalid combinations unless an
authorized shop user explicitly changes the order.

## 8.4 Product-specific pricing

The preferred pricing model is packaging-dependent pricing (Option B).
The father must be able to configure and modify prices.

Different packaging configurations for the same total weight may have
different prices. The system must not assume that price is always a
simple proportional calculation.

The business owner may later choose a different pricing method for an
individual product. The data model should not hardcode one pricing rule
for all products.

## 8.5 Minimum order policy

There is no fixed minimum order value or universal minimum order
quantity at launch.

The father decides whether to accept an order based on the order and
business circumstances. Product-level quantity constraints may be
configured where needed.

Customers must be able to order 1 kg of a product divided into multiple
smaller packets, subject to configured packaging availability and price.

## 8.6 Price snapshot rule

When an order is placed, the system must preserve the price, packaging,
quantity, and calculated line total used for that order.

A later product price change must not silently change an existing order.

If an existing order needs a price change, the customer must be informed
and approve the change before the revised price is treated as accepted.

------------------------------------------------------------------------

# 9. Ordering and Fulfilment

## 9.1 Order sources

Every order must record its source:

-   `WEBSITE`
-   `WHATSAPP`
-   `PHONE_CALL`
-   `WALK_IN`

Orders from every source must be visible in the same shopkeeper
order-management interface.

## 9.2 Fulfilment methods

Customers may choose:

-   Home delivery.
-   Shop pickup.

The shop owner personally handles delivery at the initial launch. The
platform should not require a third-party delivery fleet.

## 9.3 Delivery charges

The father decides the delivery charge manually for each order. The
system must allow an authorized user to enter or modify the delivery
charge before the final payable amount is accepted.

The customer must be shown the applicable charge before confirming the
final order.

## 9.4 Delivery area

The initial service area is Udangudi and nearby villages.

The exact supported villages, PIN codes, delivery availability rules,
and any exceptions remain to be confirmed.

## 9.5 Delivery address

The customer address should capture:

-   Recipient/customer name.
-   Phone number.
-   Village/locality.
-   Street.
-   Address details.
-   Landmark.
-   PIN code.

GPS/map location is not part of the approved mandatory address
requirement.

Customers may edit saved addresses. However, each placed order must
preserve the exact address snapshot selected for that order. Updating
the customer's profile later must not change the destination of an
existing order.

## 9.6 Delivery scheduling

Customers may express a preferred delivery date/time. The father may
adjust the schedule based on shop availability and delivery feasibility.

The exact time-slot rules and business operating hours remain to be
confirmed.

## 9.7 Shop pickup

Shop pickup is supported. Pickup readiness, collection confirmation, and
any pickup verification process require final business-owner
confirmation.

------------------------------------------------------------------------

# 10. Order Lifecycle and Changes

## 10.1 Proposed lifecycle

The initial lifecycle is:

1.  Order placed.
2.  Automatically accepted, subject to shopkeeper control.
3.  Preparing.
4.  Ready for pickup or out for delivery.
5.  Completed.

The father may reject or modify an order. The exact status model must
include rejection and cancellation states and should distinguish order
status from payment status.

For delivery orders, the practical progression is expected to include
`READY_FOR_DELIVERY` and `OUT_FOR_DELIVERY`. For pickup orders, it
should include `READY_FOR_PICKUP` and collection/completion.

The business owner may add notes to an order.

## 10.2 Automatic acceptance with shopkeeper control

The intended behaviour is that an order is automatically accepted
initially, but the father can reject or modify it.

The exact point at which stock is reserved and whether an order is
considered confirmed immediately or remains in a review state must be
consistent with the approved inventory rule and finalized during system
design.

## 10.3 Customer modifications

-   Before order confirmation: customer may edit the order, subject to
    availability and validation.
-   After confirmation: customer requests a modification and the father
    approves it.
-   Once preparation has started: changes require coordination with the
    father and his approval.
-   A modification must recalculate applicable totals and stock
    reservations.
-   Existing accepted price snapshots must not be silently overwritten.
-   Price increases or other material changes require customer approval.

## 10.4 Cancellation

Customers may request cancellation through the website or contact the
father through phone/WhatsApp.

The father or an authorized user processes the cancellation. Stock
reservations must be released according to the inventory rules.

The exact cancellation cut-off and refund timelines remain to be
confirmed.

## 10.5 Returns and refunds

The father reviews each return/refund request and decides the outcome.

The platform must record the request, decision, reason, relevant
order/payment details, and status. The exact eligible reasons, refund
method, and timelines remain to be confirmed.

------------------------------------------------------------------------

# 11. Payments

## 11.1 Supported payment modes

Customers may pay online or pay through a method collected/handled by
the father.

The exact accepted direct payment methods (cash, UPI transfer, bank
transfer, etc.) must be confirmed.

## 11.2 Verification

-   Online payments should be verified automatically through the payment
    provider.
-   Authorized shop users must have a manual reconciliation/verification
    process for exceptional cases and directly collected payments.
-   A manual status change must record who performed it, when, and the
    evidence/reference where available.
-   The system must not treat a browser redirect or customer screenshot
    alone as authoritative proof of an online payment.
-   Payment verification must use trusted server-side provider
    confirmation.

## 11.3 Payment status

Payment status must be separate from order status. Candidate states:

-   `PENDING`
-   `PAID`
-   `FAILED`
-   `PARTIALLY_PAID` (only if the business approves partial payments)
-   `REFUND_PENDING`
-   `REFUNDED`
-   `PARTIALLY_REFUNDED`

Partial payments and split payments are not yet approved and must not be
enabled without a business decision.

## 11.4 Payment security

Payment credentials and provider secrets must never be exposed to
customer-facing clients or unauthorized shop users. Payment amount must
be calculated and validated server-side from the accepted order data.

------------------------------------------------------------------------

# 12. WhatsApp Business

WhatsApp is a preferred customer communication and ordering channel.

The business currently has a WhatsApp Business account and intends to
start with that account, subject to technical eligibility and
provider/platform requirements.

The intended customer experience combines:

1.  Natural conversational ordering.
2.  Product catalogue browsing.
3.  Guided ordering.
4.  Human assistance from the father.

WhatsApp-originated orders must be recorded in the central order system
and linked to the customer phone number where identity can be verified.

The platform should support relevant automated order notifications
through WhatsApp where permitted.

**Technical feasibility note:** The exact WhatsApp integration method,
existing-number coexistence/migration support, message templates, opt-in
requirements, costs, and business verification requirements must be
investigated before implementation. Do not assume that a normal WhatsApp
Business mobile app account automatically provides API access.

------------------------------------------------------------------------

# 13. Notifications and Communication

Customers should receive relevant notifications for:

-   Order placed.
-   Order confirmed or rejected.
-   Payment verified or payment issue.
-   Order preparing.
-   Ready for pickup.
-   Out for delivery.
-   Completed.
-   Cancellation.
-   Modification request or decision.
-   Refund decision/status where applicable.

WhatsApp is the preferred channel. The final channel fallback rules
(SMS, email, website notification) remain to be decided.

The father should receive new-order and relevant payment/order alerts.

Notification delivery failures must not corrupt the order or payment
state.

------------------------------------------------------------------------

# 14. Shop Dashboard and Reports

## 14.1 Dashboard

The proposed shop dashboard includes:

-   Today's orders.
-   Pending order confirmations/reviews.
-   Orders being prepared.
-   Pending payments.
-   Today's sales and revenue.
-   Low-stock products.
-   Recent customers.
-   WhatsApp enquiries.

Dashboard figures must be derived from reliable order/payment/inventory
records and should make date ranges and status definitions clear.

## 14.2 Customer purchase history

Authorized shop users should be able to view business-relevant customer
information:

-   Previous orders and dates.
-   Products and quantities purchased.
-   Order totals.
-   Payment status.
-   Order status.
-   Relevant order delivery address.
-   Frequently purchased products.
-   Pending balances, only if a credit/dues policy is later approved.
-   Customer-specific business notes.
-   Saved addresses where access is permitted.
-   Repeat-order capability.

Do not expose unnecessary sensitive personal information in analytics or
general reports. Customer data access must be role-controlled and
limited to business needs.

## 14.3 Reports

The business wants all of the following report categories:

-   Daily, weekly, and monthly sales.
-   Product-wise sales.
-   Profit and expense reports.
-   Inventory and stock movement.
-   Customer purchase reports.
-   Payment collection and pending balances.
-   Order-source performance: website, WhatsApp, phone call, and
    walk-in.

**Data dependency:** Profit reports require accurate product cost data
and expense records. Cost price and expense management have not yet been
fully specified. Until these are implemented and populated, the system
must not present calculated profit as authoritative.

------------------------------------------------------------------------

# 15. Language and Content

The customer experience should support:

-   English.
-   Tamil script.
-   Tanglish (Tamil written using English letters).

Customers should be able to use their preferred language. The exact
language-selection behaviour and default language require confirmation.

Tamil and Tanglish content should be curated and reviewed for clarity.
Critical transactional values such as quantities, prices, order IDs, and
dates must remain unambiguous.

Product names and descriptions may need separate English and Tamil
fields. Tanglish content may be maintained for selected high-value
customer-facing content.

------------------------------------------------------------------------

# 16. Business Constraints and Assumptions

## 16.1 Confirmed constraints

-   Initial service area is Udangudi and nearby villages.
-   The business is wholesale-oriented.
-   The father personally handles delivery initially.
-   The father controls manual delivery charges.
-   Customers can choose delivery or shop pickup.
-   Customers can order at any time; fulfilment follows shop
    availability.
-   Customers may use the website, WhatsApp, phone calls, or walk into
    the shop.
-   The verified phone number is the primary customer identity.
-   The website is the first release; mobile applications follow later.
-   Product prices and packaging configurations are shopkeeper-managed.

## 16.2 Assumptions requiring validation

-   The shop has a reliable internet connection and a suitable device
    for managing orders.
-   The business owner can provide the real product catalogue, photos,
    prices, and stock data.
-   The business can obtain/maintain the necessary payment gateway and
    messaging-provider accounts.
-   Customers in the service area can receive OTP messages.
-   The existing WhatsApp Business number can be used with the chosen
    integration approach, subject to provider rules.

## 16.3 Decisions still open

The following must be confirmed before production design or launch:

1.  Exact shop legal/business details, public contact details, and
    address.
2.  Exact list of serviceable villages and PIN codes.
3.  Shop opening hours and delivery/pickup operating windows.
4.  Actual product catalogue, SKU strategy, categories, and product
    photos.
5.  Actual pack sizes, loose-weight rules, minimum increments, and
    product-specific pricing.
6.  Whether the father and brother may manage user accounts/security
    settings identically.
7.  Mother's access to customer records, payments, reports, and
    returns/refunds.
8.  Exact accepted direct payment modes and whether partial
    payment/credit is allowed.
9.  Whether every online order is immediately accepted or first enters a
    review state.
10. Pickup verification and collection confirmation process.
11. Cancellation cut-off and refund timelines.
12. Return/refund eligibility reasons and policy.
13. WhatsApp Business API/provider method, account
    migration/coexistence, opt-in, templates, and budget.
14. OTP provider and fallback process.
15. Notification channel fallback and customer consent.
16. Delivery time-slot and rescheduling rules.
17. Whether customer-specific pricing or discounts are required for
    different wholesale customer categories.
18. Cost-price and expense data needed for profit reporting.
19. Language defaults and translation ownership.
20. Website domain, hosting, backup, support, and production operating
    responsibilities.
21. Privacy policy, terms, consent, retention, and applicable
    legal/compliance requirements.
22. Launch date, budget, and measurable first-year success targets.

------------------------------------------------------------------------

# 17. Risks

  -----------------------------------------------------------------------
  Risk                    Business impact         Mitigation
  ----------------------- ----------------------- -----------------------
  Incorrect product/price Wrong customer orders   Owner-approved
  data                    and disputes            catalogue import and
                                                  review

  Duplicate customer      Fragmented order        Normalized verified
  records                 history                 phone identity and
                                                  account-linking
                                                  workflow

  Unverified payment      Financial loss          Server-side payment
  updates                                         verification and
                                                  auditable manual
                                                  reconciliation

  Incorrect stock         Overselling or          Atomic reservation,
  reservation             unavailable products    release, and adjustment
                                                  rules

  WhatsApp API            Delayed WhatsApp        Feasibility assessment
  constraints             ordering                before committing to
                                                  integration

  OTP delivery failure    Customers cannot access Select reliable
                          accounts                provider and define
                                                  recovery process

  Unclear delivery        Orders the shop cannot  Configure serviceable
  coverage                fulfil                  villages/PIN codes

  Unauthorized data       Customer privacy breach Role-based access,
  access                                          least privilege, and
                                                  audit logging

  Price changes on        Customer disputes       Immutable order price
  existing orders                                 snapshots and customer
                                                  approval for revisions

  Inaccurate profit       Incorrect business      Require cost and
  reports                 decisions               expense data before
                                                  showing profit
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 18. Business Acceptance Criteria

The business owner should accept the initial release only when the
following are demonstrated using realistic test data:

1.  A customer can register with OTP and complete a profile.
2.  A shop-created customer can later verify the same phone number and
    access the linked account.
3.  Duplicate customer records are prevented or safely reconciled.
4.  Customers can browse all active products and see correct
    packaging/pricing information.
5.  A customer can order a total quantity using valid packet
    combinations (for example, 1kg as 20 × 50g or 10 × 100g where those
    packs are configured).
6.  Invalid packaging combinations are rejected with a clear
    explanation.
7.  A product price change does not alter an already placed order.
8.  Customers can choose delivery or pickup.
9.  The father can set the delivery charge for an order.
10. An order stores an immutable delivery-address snapshot.
11. Orders from all four sources appear in the central management
    system.
12. The father can create an order for a phone-call or walk-in customer.
13. Stock is reserved on acceptance and released on cancellation,
    without overselling under concurrent orders.
14. Online payments are verified server-side; direct collections can be
    recorded by authorized users.
15. Customers can request cancellation/modification and the father can
    process the request.
16. Relevant order updates are sent through the configured notification
    channel.
17. The father, mother, and brother have separate accounts with their
    approved permissions.
18. Customer users cannot access another customer's orders or private
    account data.
19. Shop users can view business-relevant customer purchase history
    according to their permissions.
20. Reports reconcile to the underlying order, payment, and inventory
    records.
21. Tamil and English customer-facing workflows are usable; approved
    Tanglish content is consistent.
22. The website is usable on common mobile and desktop screen sizes.
23. Security, backup, error handling, and production deployment checks
    pass.

------------------------------------------------------------------------

# 19. Glossary

  -----------------------------------------------------------------------
  Term                                Meaning
  ----------------------------------- -----------------------------------
  BRD                                 Business Requirements Document

  SRS                                 Software Requirements Specification

  OTP                                 One-Time Password used for phone
                                      verification

  SKU                                 Stock Keeping Unit identifying a
                                      product/variant

  Order source                        Channel through which an order was
                                      received

  Order snapshot                      Values preserved at the time an
                                      order was placed

  Stock reservation                   Temporarily allocating inventory to
                                      an accepted order

  Tanglish                            Tamil written using English/Roman
                                      letters

  RBAC                                Role-Based Access Control

  Payment reconciliation              Matching recorded payments with
                                      provider/bank/collection evidence
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 20. Change Control

Any change to an approved business rule must be recorded with:

-   Requirement ID.
-   Previous decision.
-   Proposed change.
-   Reason.
-   Business owner approval.
-   Date.
-   Affected workflows, data, APIs, tests, and documents.

Do not silently change business rules during implementation.

------------------------------------------------------------------------

**End of BRD --- Version 1.0**
