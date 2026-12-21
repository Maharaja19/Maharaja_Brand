import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import routes from '../routes';
import { errorHandler, notFoundHandler } from '../middleware/errorHandler';
import { sanitizeBody } from '../middleware/validation';
import { handleRazorpayWebhook } from '../controllers/orders';
import { env } from '../config/env';
import {
  AdminUserModel,
  UserModel,
  ProductModel,
  StockLevelModel,
  OrderModel,
} from '../models';
import { generateAccessToken } from '../middleware/auth';
import { APPROVED_ROLE_PERMISSIONS } from '../config/roles';
import { DEFAULT_SHOP_SETTINGS } from '@maharaja-brands/shared';

function createFullStackApp() {
  const app = express();
  app.post(
    '/api/orders/razorpay/webhook',
    express.raw({ type: 'application/json', limit: '2mb' }),
    (req, res, next) => {
      Promise.resolve(handleRazorpayWebhook(req, res)).catch(next);
    }
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());
  app.use(sanitizeBody);
  app.use('/api', routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe('Phase 1 Batch 7 — Full-Stack API E2E Integration & Release Readiness', () => {
  const app = createFullStackApp();
  let fatherToken: string;
  let brotherToken: string;
  let motherToken: string;
  let customerToken: string;
  let otherCustomerToken: string;
  let productId: string;
  let variantId: string;

  beforeEach(async () => {
    env.razorpay.webhookSecret = 'b7-webhook-secret-1234567890';

    const pwHash = await bcrypt.hash('Pass@1234', 10);
    const father = await AdminUserModel.create({
      username: 'b7_father',
      email: 'b7_father@test.com',
      name: 'Father Owner',
      role: 'super-admin',
      permissions: APPROVED_ROLE_PERMISSIONS['super-admin'],
      isActive: true,
      passwordHash: pwHash,
    });
    fatherToken = generateAccessToken({ id: father.id, type: 'admin', tokenVersion: 0 });

    const brother = await AdminUserModel.create({
      username: 'b7_brother',
      email: 'b7_brother@test.com',
      name: 'Brother CoOwner',
      role: 'admin',
      permissions: APPROVED_ROLE_PERMISSIONS.admin,
      isActive: true,
      passwordHash: pwHash,
    });
    brotherToken = generateAccessToken({ id: brother.id, type: 'admin', tokenVersion: 0 });

    const mother = await AdminUserModel.create({
      username: 'b7_mother',
      email: 'b7_mother@test.com',
      name: 'Mother Ops',
      role: 'manager',
      permissions: APPROVED_ROLE_PERMISSIONS.manager,
      isActive: true,
      passwordHash: pwHash,
    });
    motherToken = generateAccessToken({ id: mother.id, type: 'admin', tokenVersion: 0 });

    const customer = await UserModel.create({
      phone: '9876511100',
      name: 'E2E Customer',
      isVerified: true,
      tokenVersion: 0,
    });
    customerToken = generateAccessToken({ id: customer.id, type: 'user', tokenVersion: 0 });

    const otherCustomer = await UserModel.create({
      phone: '9876522200',
      name: 'Other Customer',
      isVerified: true,
      tokenVersion: 0,
    });
    otherCustomerToken = generateAccessToken({ id: otherCustomer.id, type: 'user', tokenVersion: 0 });

    const product = await ProductModel.create({
      name: { ta: 'மிளகு', en: 'Black Pepper' },
      description: { ta: 'தரமான மிளகு', en: 'Premium Black Pepper' },
      category: 'spices',
      sellingMethod: 'loose-weight',
      stockUnit: 'g',
      packagingOptions: [
        { size: '500g', weightValue: 500, unit: 'g', price: { amount: 250, currency: 'INR' }, isActive: true },
        { size: '250g', weightValue: 250, unit: 'g', price: { amount: 130, currency: 'INR' }, isActive: true },
      ],
      createdBy: father.id,
      updatedBy: father.id,
      variants: [{
        size: '1kg',
        unit: 'g',
        sku: 'PEP-B7-1KG',
        price: { regular: { amount: 520, currency: 'INR' }, sale: { amount: 480, currency: 'INR' } },
        stock: 1500,
        isActive: true,
      }],
      isActive: true,
    });
    productId = product.id;
    variantId = String(product.variants[0]._id);

    await StockLevelModel.create({
      productId: product._id,
      variantId: product.variants[0]._id,
      available: 1500,
      reserved: 0,
      lowStockThreshold: 200,
    });
  });

  it('completes customer E2E journey: public settings, product variant id, sale-price cart, order, mod request, and logout revocation', async () => {
    // Public settings return clean 404 when unconfigured (never hangs) and never expose secrets when configured
    await request(app).get('/api/settings/public').expect(404);
    const putRes = await request(app)
      .put('/api/settings')
      .set('Authorization', `Bearer ${fatherToken}`)
      .send({
        ...DEFAULT_SHOP_SETTINGS,
        logo: undefined,
        favicon: undefined,
        phone: '9000000001',
        email: 'shop@test.com',
        address: { ...DEFAULT_SHOP_SETTINGS.address, createdAt: undefined, line1: 'Main Street', phone: '9000000001' },
        pickup: {
          ...DEFAULT_SHOP_SETTINGS.pickup,
          address: { ...DEFAULT_SHOP_SETTINGS.pickup.address, createdAt: undefined, line1: 'Main Street', phone: '9000000001' },
        },
      });
    expect(putRes.body).toMatchObject({ success: true });
    const pubSettings = await request(app).get('/api/settings/public').expect(200);
    expect(pubSettings.body.data.razorpay).toBeUndefined();

    // Product detail returns id on both product and variants (even on .lean())
    const prodRes = await request(app).get(`/api/products/${productId}`).expect(200);
    expect(prodRes.body.data.id).toBe(productId);
    expect(prodRes.body.data.variants[0].id).toBe(variantId);
    expect(prodRes.body.data.createdBy).toBeUndefined();

    // Add wholesale-packaged product to cart and verify sale price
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

    const cartRes = await request(app).get('/api/cart').set('Authorization', `Bearer ${customerToken}`).expect(200);
    expect(cartRes.body.data.subtotal.amount).toBe(480);

    // Place order & request modification
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        deliveryType: 'pickup',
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
    expect(orderRes.body.data.total.amount).toBe(500); // 2 x 250 packet price

    // Cross-customer isolation
    await request(app).get(`/api/orders/${orderId}`).set('Authorization', `Bearer ${otherCustomerToken}`).expect(403);

    // Modification request
    const modRes = await request(app)
      .post(`/api/orders/${orderId}/modification-request`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ message: 'Pack as 4x250g please' })
      .expect(201);
    const requestId = modRes.body.data.modificationRequests[0]._id;

    // Mother approves modification request, blocked from audit/payment
    await request(app)
      .patch(`/api/orders/admin/${orderId}/modification-requests/${requestId}`)
      .set('Authorization', `Bearer ${motherToken}`)
      .send({ decision: 'approved', resolutionNote: 'Approved' })
      .expect(200);
    await request(app).get('/api/audit').set('Authorization', `Bearer ${motherToken}`).expect(403);

    // Brother verifies payment & records offline payment, blocked from staff creation
    await request(app)
      .post(`/api/orders/admin/${orderId}/payment`)
      .set('Authorization', `Bearer ${brotherToken}`)
      .send({ method: 'cash', amount: 500, reference: 'E2E-CASH-1' })
      .expect(200);
    await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${brotherToken}`)
      .send({ username: 'x', email: 'x@test.com', password: 'password123', name: 'X', role: 'staff' })
      .expect(403);

    // Father reads audit log
    const auditRes = await request(app).get('/api/audit').set('Authorization', `Bearer ${fatherToken}`).expect(200);
    expect(auditRes.body.data.length).toBeGreaterThanOrEqual(2);

    // Customer logout revokes JWT
    await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${customerToken}`).expect(200);
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`).expect(401);
  });

  it('prevents overselling under concurrent order requests and verifies Razorpay webhook HMAC', async () => {
    // 1500g available: two concurrent 1kg orders -> exactly one succeeds, one fails OUT_OF_STOCK
    const payload = {
      deliveryType: 'pickup',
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
    };

    const [r1, r2] = await Promise.all([
      request(app).post('/api/orders').set('Authorization', `Bearer ${customerToken}`).send(payload),
      request(app).post('/api/orders').set('Authorization', `Bearer ${otherCustomerToken}`).send(payload),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const sl = await StockLevelModel.findOne({ variantId }).lean();
    expect(sl?.reserved).toBe(1000);

    // Invalid webhook signature rejected without touching order
    const winner = r1.status === 201 ? r1.body.data : r2.body.data;
    await OrderModel.updateOne({ _id: winner.id }, { $set: { razorpayOrderId: 'rzp_ord_b7_1' } });
    const whBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_b7_1', order_id: 'rzp_ord_b7_1', amount: 50000 } } },
    });
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'bad')
      .send(whBody)
      .expect(401);

    const validSig = crypto.createHmac('sha256', env.razorpay.webhookSecret).update(whBody).digest('hex');
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .set('x-razorpay-event-id', 'evt_b7_1')
      .send(whBody)
      .expect(200);

    const slAfter = await StockLevelModel.findOne({ variantId }).lean();
    expect(slAfter?.available).toBe(500);
    expect(slAfter?.reserved).toBe(0);
  });
});
