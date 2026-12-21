import { describe, it, expect, beforeEach } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../middleware/errorHandler';
import { validateEnv, env } from '../config/env';
import { handleRazorpayWebhook } from '../controllers/orders';
import adminUserRoutes from '../routes/adminUsers';
import inventoryRoutes from '../routes/inventory';
import auditRoutes from '../routes/audit';
import { sanitizeAuditMetadata, recordAuditLog } from '../services/audit';
import {
  AdminUserModel,
  UserModel,
  ProductModel,
  StockLevelModel,
  OrderModel,
  AuditLogModel,
  WebhookEventModel,
} from '../models';
import { generateAccessToken } from '../middleware/auth';
import { APPROVED_ROLE_PERMISSIONS } from '../config/roles';

const WEBHOOK_SECRET = 'test-webhook-secret-for-batch5-hmac-123456';

function signRawBody(rawBody: string, secret = WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

function createTestApp() {
  const app = express();
  // Mirror production order: raw body parser BEFORE express.json()
  app.post(
    '/api/orders/razorpay/webhook',
    express.raw({ type: 'application/json', limit: '2mb' }),
    (req, res, next) => {
      Promise.resolve(handleRazorpayWebhook(req, res)).catch(next);
    }
  );
  app.use(express.json());
  app.use('/api/admin/users', adminUserRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/audit', auditRoutes);
  app.use(errorHandler);
  return app;
}

describe('Phase 1 Batch 5 — Webhook Security, JWT Env Validation & Audit Logging', () => {
  const app = createTestApp();
  let fatherToken: string;
  let brotherToken: string;
  let motherToken: string;
  let customerToken: string;
  let productId: string;
  let variantId: string;
  let orderId: string;
  let razorpayOrderId: string;

  beforeEach(async () => {
    env.razorpay.webhookSecret = WEBHOOK_SECRET;

    const father = await AdminUserModel.create({
      username: 'b5_father',
      email: 'b5_father@test.com',
      name: 'Father Owner',
      role: 'super-admin',
      permissions: APPROVED_ROLE_PERMISSIONS['super-admin'],
      isActive: true,
      passwordHash: 'hashed',
    });
    fatherToken = generateAccessToken({ id: father.id, type: 'admin', tokenVersion: 0 });

    const brother = await AdminUserModel.create({
      username: 'b5_brother',
      email: 'b5_brother@test.com',
      name: 'Brother CoOwner',
      role: 'admin',
      permissions: APPROVED_ROLE_PERMISSIONS.admin,
      isActive: true,
      passwordHash: 'hashed',
    });
    brotherToken = generateAccessToken({ id: brother.id, type: 'admin', tokenVersion: 0 });

    const mother = await AdminUserModel.create({
      username: 'b5_mother',
      email: 'b5_mother@test.com',
      name: 'Mother Ops',
      role: 'manager',
      permissions: APPROVED_ROLE_PERMISSIONS.manager,
      isActive: true,
      passwordHash: 'hashed',
    });
    motherToken = generateAccessToken({ id: mother.id, type: 'admin', tokenVersion: 0 });

    const customer = await UserModel.create({
      phone: '9876500099',
      name: 'Webhook Buyer',
      isVerified: true,
      tokenVersion: 0,
    });
    customerToken = generateAccessToken({ id: customer.id, type: 'user', tokenVersion: 0 });

    const product = await ProductModel.create({
      name: { ta: 'மஞ்சள்', en: 'Turmeric' },
      description: { ta: 'மஞ்சள் தூள்', en: 'Turmeric Powder' },
      category: 'spices',
      createdBy: father.id,
      updatedBy: father.id,
      variants: [{
        size: '500g',
        unit: 'g',
        sku: 'TUR-B5-500G',
        price: { regular: { amount: 250, currency: 'INR' } },
        stock: 10,
        isActive: true,
      }],
      isActive: true,
    });
    productId = product.id;
    variantId = String(product.variants[0]._id);

    await StockLevelModel.create({
      productId: product._id,
      variantId: product.variants[0]._id,
      available: 10,
      reserved: 2,
      lowStockThreshold: 2,
    });

    razorpayOrderId = 'order_b5_test_12345';
    const order = await OrderModel.create({
      orderNumber: 'MB-B5-0001',
      source: 'WEBSITE',
      userId: customer._id,
      userName: customer.name,
      userPhone: customer.phone,
      items: [{
        productId: product._id,
        productName: product.name,
        variantId: product.variants[0]._id,
        variantSize: '500g',
        variantSku: 'TUR-B5-500G',
        quantity: 2,
        unitPrice: { amount: 250, currency: 'INR' },
        totalPrice: { amount: 500, currency: 'INR' },
      }],
      subtotal: { amount: 500, currency: 'INR' },
      discount: { amount: 0, currency: 'INR' },
      deliveryCharge: { amount: 0, currency: 'INR' },
      tax: { amount: 0, currency: 'INR' },
      total: { amount: 500, currency: 'INR' },
      paymentMethod: 'upi',
      paymentStatus: 'pending',
      razorpayOrderId,
      status: 'pending',
      deliveryType: 'pickup',
    });
    orderId = order.id;
  });

  it('rejects missing, malformed, and invalid Razorpay webhook signatures', async () => {
    const rawBody = JSON.stringify({ event: 'payment.captured', payload: {} });

    // Missing signature
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .send(rawBody)
      .expect(400);

    // Malformed signature
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'not-valid-hex!')
      .send(rawBody)
      .expect(401);

    // Wrong HMAC signature
    const badSig = signRawBody(rawBody, 'wrong-secret');
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', badSig)
      .send(rawBody)
      .expect(401);

    const invalidSigLogs = await AuditLogModel.find({ action: 'webhook.razorpay.invalid_signature' }).lean();
    expect(invalidSigLogs.length).toBeGreaterThanOrEqual(2);
  });

  it('processes valid Razorpay webhook once, deducts stock, and deduplicates retries', async () => {
    const payloadObj = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_b5_001',
            order_id: razorpayOrderId,
            amount: 50000,
            notes: { orderId },
          },
        },
      },
    };
    const rawBody = JSON.stringify(payloadObj);
    const sig = signRawBody(rawBody);

    const first = await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .set('x-razorpay-event-id', 'evt_b5_001')
      .send(rawBody)
      .expect(200);
    expect(first.body.data.processed).toBe(true);

    const updatedOrder = await OrderModel.findById(orderId).lean();
    expect(updatedOrder?.paymentStatus).toBe('completed');
    expect(updatedOrder?.verification?.paymentVerified).toBe(true);

    let sl = await StockLevelModel.findOne({ variantId }).lean();
    expect(sl?.available).toBe(8);
    expect(sl?.reserved).toBe(0);

    // Retry delivery with identical event ID must be safely ignored
    const retry = await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', sig)
      .set('x-razorpay-event-id', 'evt_b5_001')
      .send(rawBody)
      .expect(200);
    expect(retry.body.data.duplicate).toBe(true);

    sl = await StockLevelModel.findOne({ variantId }).lean();
    expect(sl?.available).toBe(8);
    expect(await WebhookEventModel.countDocuments({ eventId: 'evt_b5_001' })).toBe(1);
    expect(await AuditLogModel.countDocuments({ action: 'webhook.razorpay.payment.captured' })).toBe(1);
  });

  it('rejects mismatched orderId association and mismatched payment amount in webhook', async () => {
    const mismatchOrderBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_b5_002',
            order_id: razorpayOrderId,
            amount: 50000,
            notes: { orderId: '000000000000000000000000' },
          },
        },
      },
    });
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signRawBody(mismatchOrderBody))
      .set('x-razorpay-event-id', 'evt_b5_mismatch_order')
      .send(mismatchOrderBody)
      .expect(400);

    const mismatchAmountBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_b5_003',
            order_id: razorpayOrderId,
            amount: 100, // wrong paise
          },
        },
      },
    });
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signRawBody(mismatchAmountBody))
      .set('x-razorpay-event-id', 'evt_b5_mismatch_amt')
      .send(mismatchAmountBody)
      .expect(400);
  });

  it('enforces strong non-default distinct JWT secrets in production without leaking secret values', () => {
    expect(() => validateEnv({ NODE_ENV: 'development' })).not.toThrow();
    expect(() => validateEnv({ NODE_ENV: 'test' })).not.toThrow();

    expect(() => validateEnv({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);

    const weakSecret = 'short-secret-value-123';
    try {
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: weakSecret,
        JWT_REFRESH_SECRET: weakSecret,
      });
      expect.unreachable('Should have thrown');
    } catch (err) {
      const msg = (err as Error).message;
      expect(msg).not.toContain(weakSecret);
      expect(msg).toContain('JWT_SECRET');
      expect(msg).toContain('JWT_REFRESH_SECRET');
    }

    expect(() => validateEnv({
      NODE_ENV: 'production',
      JWT_SECRET: 'your-super-secret-jwt-key-change-in-production',
      JWT_REFRESH_SECRET: 'b'.repeat(40),
    })).toThrow(/JWT_SECRET/);

    expect(() => validateEnv({
      NODE_ENV: 'production',
      JWT_SECRET: 'a'.repeat(40),
      JWT_REFRESH_SECRET: 'b'.repeat(40),
    })).not.toThrow();
  });

  it('sanitizes sensitive fields from audit metadata and restricts /api/audit to owner (read-only)', async () => {
    const cleaned = sanitizeAuditMetadata({
      role: 'manager',
      password: 'plain-password',
      nested: { otp: '123456', keySecret: 'rzp_sec', note: 'ok' },
    }) as Record<string, unknown>;

    expect(cleaned.role).toBe('manager');
    expect(cleaned.password).toBeUndefined();
    expect((cleaned.nested as Record<string, unknown>).otp).toBeUndefined();
    expect((cleaned.nested as Record<string, unknown>).keySecret).toBeUndefined();
    expect((cleaned.nested as Record<string, unknown>).note).toBe('ok');

    await recordAuditLog({
      actorRole: 'admin',
      actorName: 'Father Owner',
      action: 'inventory.adjust',
      resourceType: 'stock_level',
      resourceId: variantId,
      metadata: { quantity: 5, secret: 'should-be-stripped' },
    });

    // Customer, Brother, Mother cannot read audit logs
    await request(app).get('/api/audit').set('Authorization', `Bearer ${customerToken}`).expect(401);
    await request(app).get('/api/audit').set('Authorization', `Bearer ${brotherToken}`).expect(403);
    await request(app).get('/api/audit').set('Authorization', `Bearer ${motherToken}`).expect(403);

    // Father (super-admin) can read audit logs
    const res = await request(app).get('/api/audit').set('Authorization', `Bearer ${fatherToken}`).expect(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].metadata?.secret).toBeUndefined();

    // Mutation routes do not exist (append-only audit trail)
    await request(app)
      .delete(`/api/audit/${res.body.data[0]._id}`)
      .set('Authorization', `Bearer ${fatherToken}`)
      .expect(404);

    // Application-layer Mongoose guards block direct updates/deletes
    await expect(AuditLogModel.updateOne({ _id: res.body.data[0]._id }, { $set: { action: 'tampered' } })).rejects.toThrow(/append-only/i);
    await expect(AuditLogModel.deleteOne({ _id: res.body.data[0]._id })).rejects.toThrow(/append-only/i);
    await expect(AuditLogModel.deleteMany({})).rejects.toThrow(/append-only/i);
  });

  it('handles concurrent duplicate Razorpay webhooks without 500 or double stock deduction', async () => {
    const rawBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_b5_concurrent',
            order_id: razorpayOrderId,
            amount: 50000,
          },
        },
      },
    });
    const sig = signRawBody(rawBody);

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/orders/razorpay/webhook')
        .set('Content-Type', 'application/json')
        .set('x-razorpay-signature', sig)
        .set('x-razorpay-event-id', 'evt_b5_concurrent')
        .send(rawBody),
      request(app)
        .post('/api/orders/razorpay/webhook')
        .set('Content-Type', 'application/json')
        .set('x-razorpay-signature', sig)
        .set('x-razorpay-event-id', 'evt_b5_concurrent')
        .send(rawBody),
    ]);

    const statuses = [r1.status, r2.status];
    expect(statuses).not.toContain(500);
    expect(statuses).toContain(200);
    expect(statuses.every(s => s === 200 || s === 409)).toBe(true);

    const sl = await StockLevelModel.findOne({ variantId }).lean();
    expect(sl?.available).toBe(8);
    expect(sl?.reserved).toBe(0);
    expect(await WebhookEventModel.countDocuments({ eventId: 'evt_b5_concurrent' })).toBe(1);
  });

  it('marks failed webhook attempts as failed and allows safe retry to completion', async () => {
    // First attempt fails validation (amount mismatch) -> marked failed, order untouched
    const badBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_b5_retry', order_id: razorpayOrderId, amount: 100 },
        },
      },
    });
    await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signRawBody(badBody))
      .set('x-razorpay-event-id', 'evt_b5_retry')
      .send(badBody)
      .expect(400);

    const failedRecord = await WebhookEventModel.findOne({ eventId: 'evt_b5_retry' }).lean();
    expect(failedRecord?.status).toBe('failed');

    // Retry with valid amount succeeds and reclaims the failed record
    const goodBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_b5_retry', order_id: razorpayOrderId, amount: 50000 },
        },
      },
    });
    const okRes = await request(app)
      .post('/api/orders/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signRawBody(goodBody))
      .set('x-razorpay-event-id', 'evt_b5_retry')
      .send(goodBody)
      .expect(200);
    expect(okRes.body.data.processed).toBe(true);

    const finalRecord = await WebhookEventModel.findOne({ eventId: 'evt_b5_retry' }).lean();
    expect(finalRecord?.status).toBe('processed');
  });
});
