import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import orderRoutes from '../routes/orders';
import adminUserRoutes from '../routes/adminUsers';
import cartRoutes from '../routes/cart';
import { errorHandler } from '../middleware/errorHandler';
import {
  AdminUserModel,
  UserModel,
  ProductModel,
  StockLevelModel,
  OrderModel,
} from '../models';
import { generateAccessToken } from '../middleware/auth';
import { APPROVED_ROLE_PERMISSIONS } from '../config/roles';

const app = express();
app.use(express.json());
app.use('/api/orders', orderRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/cart', cartRoutes);
app.use(errorHandler);

describe('Phase 1 Batch 4 — Order Management, Staff Operations & RBAC', () => {
  let fatherToken: string;
  let fatherId: string;
  let brotherToken: string;
  let motherToken: string;
  let productId: string;
  let variantId: string;

  beforeEach(async () => {
    const father = await AdminUserModel.create({
      username: 'father_owner',
      email: 'father@test.com',
      name: 'Father Owner',
      role: 'super-admin',
      permissions: APPROVED_ROLE_PERMISSIONS['super-admin'],
      isActive: true,
      passwordHash: 'hashed',
    });
    fatherId = father.id;
    fatherToken = generateAccessToken({ id: fatherId, type: 'admin', tokenVersion: 0 });

    const brother = await AdminUserModel.create({
      username: 'brother_co',
      email: 'brother@test.com',
      name: 'Brother CoOwner',
      role: 'admin',
      permissions: APPROVED_ROLE_PERMISSIONS.admin,
      isActive: true,
      passwordHash: 'hashed',
    });
    brotherToken = generateAccessToken({ id: brother.id, type: 'admin', tokenVersion: 0 });

    const mother = await AdminUserModel.create({
      username: 'mother_ops',
      email: 'mother@test.com',
      name: 'Mother Ops',
      role: 'manager',
      permissions: APPROVED_ROLE_PERMISSIONS.manager,
      isActive: true,
      passwordHash: 'hashed',
    });
    motherToken = generateAccessToken({ id: mother.id, type: 'admin', tokenVersion: 0 });

    const product = await ProductModel.create({
      name: { ta: 'வெந்தயம்', en: 'Vendhayam' },
      description: { ta: 'தூய வெந்தயம்', en: 'Pure fenugreek seeds' },
      category: 'spices',
      brand: 'Maharaja Brands',
      sellingMethod: 'both',
      stockUnit: 'g',
      packagingOptions: [
        { size: '100g', weightValue: 100, unit: 'g', price: { amount: 25, currency: 'INR' }, isActive: true },
        { size: '250g', weightValue: 250, unit: 'g', price: { amount: 60, currency: 'INR' }, isActive: true },
        { size: '500g', weightValue: 500, unit: 'g', price: { amount: 115, currency: 'INR' }, isActive: true },
      ],
      variants: [{
        size: 'bulk',
        unit: 'g',
        price: { regular: { amount: 230, currency: 'INR' } },
        sku: 'MB-B4-VEND-BULK',
        stock: 5000,
        lowStockThreshold: 500,
        isActive: true,
      }],
      images: [],
      tags: [],
      isActive: true,
      isFeatured: false,
      sortOrder: 0,
      createdBy: fatherId,
      updatedBy: fatherId,
    });
    productId = product.id;
    variantId = product.variants[0]._id.toString();

    await StockLevelModel.create({
      productId: product._id,
      variantId: product.variants[0]._id,
      available: 5000,
      reserved: 0,
      total: 5000,
    });
  });

  it('creates WHATSAPP order by Father preserving source separate from createdBy, auto-creating unverified customer', async () => {
    const res = await request(app)
      .post('/api/orders/admin')
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({
        source: 'WHATSAPP',
        customerPhone: '+91 98765-11111',
        customerName: 'WhatsApp Buyer',
        deliveryType: 'delivery',
        deliveryCharge: 30,
        discount: 10,
        paymentMethod: 'cod',
        note: 'Confirmed over WhatsApp chat',
        deliveryAddress: {
          type: 'home',
          name: 'WhatsApp Buyer',
          phone: '9876511111',
          line1: '12 Market Rd',
          city: 'Udangudi',
          state: 'Tamil Nadu',
          pincode: '628203',
        },
        items: [{
          productId,
          variantId,
          quantity: 1,
          packaging: {
            requestedTotalValue: 1,
            requestedUnit: 'kg',
            breakdown: [{ size: '500g', packetCount: 2 }],
          },
        }],
      })
      .expect(201);

    const order = res.body.data;
    expect(order.source).toBe('WHATSAPP');
    expect(order.createdBy).toEqual({ id: fatherId, role: 'admin', name: 'Father Owner' });
    expect(order.subtotal.amount).toBe(230); // 2 * 115
    expect(order.deliveryCharge.amount).toBe(30);
    expect(order.discount.amount).toBe(10);
    expect(order.total.amount).toBe(250);
    expect(order.notes).toHaveLength(1);
    expect(order.items[0].stockQuantityToConsume).toBe(1000);

    const customer = await UserModel.findOne({ phone: '9876511111' }).lean();
    expect(customer?.isVerified).toBe(false);
    expect(customer?.createdByShop).toBe(true);

    // Filter orders by source=WHATSAPP & search
    const listRes = await request(app)
      .get('/api/orders/admin?source=WHATSAPP&search=9876511111')
      .set('Authorization', `Bearer ${motherToken}`)
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);
  });

  it('enforces Father/Mother/Brother RBAC and owner-only family/staff account management', async () => {
    // Brother CANNOT create/modify family/staff accounts (owner-only per BRD §6.1)
    const brotherCreateAdmin = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${brotherToken}`)
      .send({
        username: 'unauthorized_staff',
        email: 'unauth@test.com',
        password: 'password123',
        name: 'Unauth Staff',
        role: 'super-admin',
      })
      .expect(403);
    expect(brotherCreateAdmin.body.error.code).toBe('OWNER_ONLY');

    // Father CAN create staff accounts
    await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({
        username: 'new_helper',
        email: 'helper@test.com',
        password: 'password123',
        name: 'Shop Helper',
        role: 'staff',
      })
      .expect(201);

    // Create a PICKUP order
    const orderRes = await request(app)
      .post('/api/orders/admin')
      .set('Authorization', `Bearer ${brotherToken}`)
      .send({
        source: 'WALK_IN',
        customerPhone: '9876522222',
        customerName: 'Walk-in Buyer',
        deliveryType: 'pickup',
        paymentMethod: 'upi',
        items: [{ productId, variantId, quantity: 1 }],
      })
      .expect(201);
    const orderId = orderRes.body.data.id;

    // Mother CAN contact customer and add operational note
    await request(app)
      .post(`/api/orders/admin/${orderId}/verify`)
      .set('Authorization', `Bearer ${motherToken}`)
      .send({ action: 'contact-customer' })
      .expect(200);

    await request(app)
      .post(`/api/orders/admin/${orderId}/notes`)
      .set('Authorization', `Bearer ${motherToken}`)
      .send({ text: 'Customer will pick up at 5 PM' })
      .expect(201);

    // Mother CANNOT verify payment or record payment
    await request(app)
      .post(`/api/orders/admin/${orderId}/verify`)
      .set('Authorization', `Bearer ${motherToken}`)
      .send({ action: 'verify-payment' })
      .expect(403);

    await request(app)
      .post(`/api/orders/admin/${orderId}/payment`)
      .set('Authorization', `Bearer ${motherToken}`)
      .send({ method: 'cash', amount: 230, reference: 'CASH-1' })
      .expect(403);

    // Brother CAN verify payment and confirm PICKUP order WITHOUT requiring addressVerified
    await request(app)
      .post(`/api/orders/admin/${orderId}/verify`)
      .set('Authorization', `Bearer ${brotherToken}`)
      .send({ action: 'verify-payment' })
      .expect(200);

    const confirmRes = await request(app)
      .post(`/api/orders/admin/${orderId}/verify`)
      .set('Authorization', `Bearer ${brotherToken}`)
      .send({ action: 'confirm' })
      .expect(200);
    expect(confirmRes.body.data.status).toBe('confirmed');
  });

  it('supports editing order items, manual delivery charges, and idempotent payment recording', async () => {
    const orderRes = await request(app)
      .post('/api/orders/admin')
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({
        source: 'PHONE_CALL',
        customerPhone: '9876533333',
        customerName: 'Phone Buyer',
        deliveryType: 'delivery',
        paymentMethod: 'cod',
        items: [{
          productId,
          variantId,
          quantity: 1,
          packaging: {
            requestedTotalValue: 1,
            requestedUnit: 'kg',
            breakdown: [{ size: '500g', packetCount: 2 }],
          },
        }],
      })
      .expect(201);
    const orderId = orderRes.body.data.id;

    // Initial reservation is 1000g
    let sl = await StockLevelModel.findOne({ variantId }).lean();
    expect(sl?.reserved).toBe(1000);

    // Edit items: change 1 kg (2x500g) -> 1.5 kg (2x500g + 2x250g = ₹350)
    const editRes = await request(app)
      .patch(`/api/orders/admin/${orderId}/items`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({
        note: 'Customer increased quantity by 500g',
        items: [{
          productId,
          variantId,
          quantity: 1,
          packaging: {
            requestedTotalValue: 1.5,
            requestedUnit: 'kg',
            breakdown: [
              { size: '500g', packetCount: 2 },
              { size: '250g', packetCount: 2 },
            ],
          },
        }],
      })
      .expect(200);

    expect(editRes.body.data.subtotal.amount).toBe(350);
    expect(editRes.body.data.items[0].stockQuantityToConsume).toBe(1500);
    sl = await StockLevelModel.findOne({ variantId }).lean();
    expect(sl?.reserved).toBe(1500);

    // Assign manual delivery charge (₹40) -> total ₹390
    const chargeRes = await request(app)
      .patch(`/api/orders/admin/${orderId}/charges`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({ deliveryCharge: 40, note: 'Nearby village delivery' })
      .expect(200);
    expect(chargeRes.body.data.total.amount).toBe(390);

    // Record manual payment idempotently with reference
    const pay1 = await request(app)
      .post(`/api/orders/admin/${orderId}/payment`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({ method: 'cash', amount: 390, reference: 'RCPT-B4-01' })
      .expect(200);
    expect(pay1.body.data.paymentStatus).toBe('completed');
    expect(pay1.body.data.paymentRecords).toHaveLength(1);

    const pay2 = await request(app)
      .post(`/api/orders/admin/${orderId}/payment`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({ method: 'cash', amount: 390, reference: 'RCPT-B4-01' })
      .expect(200);
    expect(pay2.body.data.paymentRecords).toHaveLength(1);

    // Cancel locks out after delivery; test cancel before verify works cleanly
    const cancelRes = await request(app)
      .delete(`/api/orders/admin/${orderId}`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({ reason: 'Customer rescheduled' })
      .expect(200);
    expect(cancelRes.body.success).toBe(true);

    const saved = await OrderModel.findById(orderId).lean();
    expect(saved?.status).toBe('cancelled');
  });

  it('returns APPROVED_ROLE_PERMISSIONS from /permissions and blocks customers from staff order endpoints', async () => {
    const permsRes = await request(app)
      .get('/api/admin/users/permissions')
      .set('Authorization', `Bearer ${fatherToken}`)
      .expect(200);
    expect(permsRes.body.data.byRole.manager).toEqual(APPROVED_ROLE_PERMISSIONS.manager);
    expect(permsRes.body.data.byRole.manager).not.toContain('orders:verify-payment');
    expect(permsRes.body.data.byRole.manager).not.toContain('products:write');

    const customer = await UserModel.create({
      phone: '9876544444',
      name: 'Regular Customer',
      isVerified: true,
      tokenVersion: 0,
    });
    const customerToken = generateAccessToken({ id: customer.id, type: 'user', tokenVersion: 0 });

    await request(app)
      .get('/api/orders/admin')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(401);

    await request(app)
      .post('/api/orders/admin')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({})
      .expect(401);
  });

  it('allows customer to submit modification request preserving previous totals and enforces ownership', async () => {
    const customer = await UserModel.create({
      phone: '9876555555',
      name: 'Owner Customer',
      isVerified: true,
      tokenVersion: 0,
    });
    const otherCustomer = await UserModel.create({
      phone: '9876566666',
      name: 'Other Customer',
      isVerified: true,
      tokenVersion: 0,
    });
    const customerToken = generateAccessToken({ id: customer.id, type: 'user', tokenVersion: 0 });
    const otherToken = generateAccessToken({ id: otherCustomer.id, type: 'user', tokenVersion: 0 });

    const orderRes = await request(app)
      .post('/api/orders/admin')
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({
        source: 'WEBSITE',
        customerId: customer.id,
        deliveryType: 'pickup',
        paymentMethod: 'cod',
        items: [{ productId, variantId, quantity: 1 }],
      })
      .expect(201);
    const orderId = orderRes.body.data.id;
    const originalTotal = orderRes.body.data.total.amount;

    // Other customer cannot request modification
    await request(app)
      .post(`/api/orders/${orderId}/modification-request`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ message: 'Trying to hijack order' })
      .expect(403);

    // Owner customer submits modification request; previous total preserved & order not auto-mutated
    const modRes = await request(app)
      .post(`/api/orders/${orderId}/modification-request`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ message: 'Please split 1 kg into 10x100g packets' })
      .expect(201);

    expect(modRes.body.data.modificationRequests).toHaveLength(1);
    expect(modRes.body.data.modificationRequests[0].status).toBe('pending');
    expect(modRes.body.data.modificationRequests[0].previousTotal.amount).toBe(originalTotal);
    expect(modRes.body.data.total.amount).toBe(originalTotal);

    const requestId = modRes.body.data.modificationRequests[0]._id;

    // Customer cannot resolve modification request
    await request(app)
      .patch(`/api/orders/admin/${orderId}/modification-requests/${requestId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ decision: 'approved' })
      .expect(401);

    // Mother (orders:write) approves modification request; audit trail & previous total preserved
    const resolveRes = await request(app)
      .patch(`/api/orders/admin/${orderId}/modification-requests/${requestId}`)
      .set('Authorization', `Bearer ${motherToken}`)
      .send({ decision: 'approved', resolutionNote: 'Packed as 10x100g as requested' })
      .expect(200);

    const resolvedReq = resolveRes.body.data.modificationRequests[0];
    expect(resolvedReq.status).toBe('approved');
    expect(resolvedReq.resolvedBy).toBeTruthy();
    expect(resolvedReq.resolvedAt).toBeTruthy();
    expect(resolvedReq.resolutionNote).toBe('Packed as 10x100g as requested');
    expect(resolvedReq.previousTotal.amount).toBe(originalTotal);
    expect(resolveRes.body.data.updatedBy.name).toBe('Mother Ops');

    // Double-resolve rejected
    await request(app)
      .patch(`/api/orders/admin/${orderId}/modification-requests/${requestId}`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({ decision: 'rejected' })
      .expect(400);
  });

  it('uses sale price in cart and validates wholesale packaging breakdown in addToCart', async () => {
    const customer = await UserModel.create({
      phone: '9876577777',
      name: 'Cart Customer',
      isVerified: true,
      tokenVersion: 0,
    });
    const customerToken = generateAccessToken({ id: customer.id, type: 'user', tokenVersion: 0 });

    // Invalid packaging sum rejected
    await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productId,
        variantId,
        quantity: 1,
        packaging: {
          requestedTotalValue: 1,
          requestedUnit: 'kg',
          breakdown: [{ size: '500g', packetCount: 1 }], // only 500g != 1kg
        },
      })
      .expect(400);

    // Set sale price on variant to verify cart uses sale price instead of regular
    await ProductModel.updateOne(
      { _id: productId, 'variants._id': variantId },
      { $set: { 'variants.$.price.sale': { amount: 180, currency: 'INR' } } }
    );

    // Valid packaging accepted
    await request(app)
      .post('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        productId,
        variantId,
        quantity: 1,
        packaging: {
          requestedTotalValue: 1,
          requestedUnit: 'kg',
          breakdown: [{ size: '500g', packetCount: 2 }],
        },
      })
      .expect(200);

    const cartRes = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    expect(cartRes.body.data.items[0].unitPrice.amount).toBe(180);
    expect(cartRes.body.data.subtotal.amount).toBe(180);
    expect(cartRes.body.data.items[0].packaging.stockQuantityToConsume).toBe(1000);
  });
});
