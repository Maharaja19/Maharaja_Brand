import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import { Types } from 'mongoose';
import authRoutes from '../routes/auth';
import orderRoutes from '../routes/orders';
import { UserModel, AdminUserModel, OrderModel } from '../models';
import { generateAccessToken } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import { errorHandler } from '../middleware/errorHandler';
import { setSmsProvider, resetSmsProvider } from '../services/sms';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use(errorHandler);

describe('Phase 1 Batch 2 — Auth & Customer Management Regression Tests', () => {
  let sentOtp = '';
  let adminToken = '';
  let adminId = '';

  beforeEach(async () => {
    sentOtp = '';
    setSmsProvider({
      name: 'mock-sms',
      isConfigured: () => true,
      sendOtp: async (_phone, otp) => {
        sentOtp = otp;
        return { sent: true, provider: 'mock-sms', messageId: 'm1' };
      },
    });

    const admin = await AdminUserModel.create({
      username: 'b2admin',
      email: 'b2admin@test.com',
      name: 'Batch2 Admin',
      role: 'super-admin',
      permissions: ['users:read', 'users:write', 'orders:read'],
      isActive: true,
      passwordHash: 'hashed',
    });
    adminId = admin.id;
    adminToken = generateAccessToken({ id: adminId, type: 'admin' });
  });

  afterEach(() => {
    resetSmsProvider();
  });

  it('returns 503 SMS_NOT_CONFIGURED when no SMS provider is configured', async () => {
    resetSmsProvider();
    const res = await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '9486611573' })
      .expect(503);

    expect(res.body.error.code).toBe('SMS_NOT_CONFIGURED');
    expect(res.body.data?.otp).toBeUndefined();
  });

  it('normalizes phone numbers, enforces OTP cooldown, and prevents duplicates', async () => {
    await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '+91 94866-11573' })
      .expect(200);

    // Immediate resend hits 60s cooldown even with alternate formatting
    const cooldownRes = await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '09486611573' })
      .expect(429);

    expect(cooldownRes.body.error.code).toBe('OTP_COOLDOWN');
    expect(await UserModel.countDocuments({ phone: '9486611573' })).toBe(1);
  });

  it('enforces OTP expiry and max attempt lockout', async () => {
    await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '9486611573' })
      .expect(200);

    const wrongOtp = sentOtp === '111111' ? '222222' : '111111';
    for (let i = 0; i < 4; i++) {
      await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone: '9486611573', otp: wrongOtp })
        .expect(400);
    }

    const lockedRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone: '9486611573', otp: wrongOtp })
      .expect(429);
    expect(lockedRes.body.error.code).toBe('OTP_MAX_ATTEMPTS');

    // Expire test
    await UserModel.updateOne(
      { phone: '9486611573' },
      { $set: { otpLastSentAt: new Date(Date.now() - 120_000) } }
    );
    await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '9486611573' })
      .expect(200);

    await UserModel.updateOne(
      { phone: '9486611573' },
      { $set: { otpExpiresAt: new Date(Date.now() - 1000) } }
    );
    const expRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone: '9486611573', otp: sentOtp })
      .expect(400);
    expect(expRes.body.error.code).toBe('OTP_EXPIRED');
  });

  it('revokes JWT tokens on logout and validates profile updates', async () => {
    await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '9486611573' })
      .expect(200);

    const loginRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone: '9486611573', otp: sentOtp })
      .expect(200);

    const { accessToken, refreshToken } = loginRes.body.data;

    // Invalid profile update rejected
    await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ email: 'not-an-email' })
      .expect(400);

    // Valid profile update works
    const profRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Ravi', language: 'en' })
      .expect(200);
    expect(profRes.body.data.name).toBe('Ravi');

    // Logout increments tokenVersion
    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    // Old access and refresh tokens are now rejected
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401);
    expect(meRes.body.error.code).toBe('TOKEN_REVOKED');

    const refRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(401);
    expect(refRes.body.error.code).toBe('TOKEN_REVOKED');
  });

  it('supports address CRUD and preserves order delivery address snapshots', async () => {
    const user = await UserModel.create({
      phone: '9486611573',
      name: 'Addr Customer',
      language: 'ta',
      isVerified: true,
    });
    const token = generateAccessToken({ id: user.id, type: 'user', tokenVersion: 0 });

    const add1 = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'home',
        name: 'Home',
        phone: '+91 9486611573',
        line1: '10 Old Street',
        city: 'Udangudi',
        state: 'Tamil Nadu',
        pincode: '628203',
      })
      .expect(201);
    const addr1Id = add1.body.data.addresses[0].id;
    expect(add1.body.data.addresses[0].isDefault).toBe(true);

    // Existing order captures snapshot
    const order = await OrderModel.create({
      orderNumber: 'MB260201001',
      userId: user._id,
      userName: 'Addr Customer',
      userPhone: '9486611573',
      items: [{
        productId: new Types.ObjectId(),
        productName: { ta: 'a', en: 'a' },
        variantId: new Types.ObjectId(),
        variantSize: '100g',
        variantSku: 'SKU-A',
        quantity: 1,
        unitPrice: { amount: 50, currency: 'INR' },
        totalPrice: { amount: 50, currency: 'INR' },
      }],
      subtotal: { amount: 50, currency: 'INR' },
      discount: { amount: 0, currency: 'INR' },
      deliveryCharge: { amount: 0, currency: 'INR' },
      tax: { amount: 0, currency: 'INR' },
      total: { amount: 50, currency: 'INR' },
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: 'pending',
      deliveryType: 'delivery',
      deliveryAddress: {
        type: 'home',
        name: 'Home',
        phone: '9486611573',
        line1: '10 Old Street',
        city: 'Udangudi',
        state: 'Tamil Nadu',
        pincode: '628203',
        isDefault: true,
        createdAt: new Date(),
      },
      timeline: [],
      verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
    });

    const add2 = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'work',
        name: 'Shop',
        phone: '9486611573',
        line1: '20 New Street',
        city: 'Udangudi',
        state: 'Tamil Nadu',
        pincode: '628203',
        isDefault: true,
      })
      .expect(201);
    const addr2Id = add2.body.data.addresses[1].id;
    expect(add2.body.data.addresses.find((a: { id: string }) => a.id === addr1Id).isDefault).toBe(false);
    expect(add2.body.data.addresses.find((a: { id: string }) => a.id === addr2Id).isDefault).toBe(true);

    // Edit & delete original address
    await request(app)
      .put(`/api/auth/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ line1: '99 Changed Street' })
      .expect(200);

    await request(app)
      .delete(`/api/auth/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // Order snapshot MUST remain untouched
    const savedOrder = await OrderModel.findById(order._id).lean();
    expect(savedOrder?.deliveryAddress?.line1).toBe('10 Old Street');

    // Set default + list
    await request(app)
      .put(`/api/auth/addresses/${addr2Id}/default`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const listRes = await request(app)
      .get('/api/auth/addresses')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].isDefault).toBe(true);
  });

  it('creates staff-assisted customer as unverified and enforces OTP claim & order ownership', async () => {
    const createRes = await request(app)
      .post('/api/auth/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ phone: '+91 9876543210', name: 'Walk-in Buyer', language: 'ta' })
      .expect(201);

    expect(createRes.body.data.phone).toBe('9876543210');
    expect(createRes.body.data.isVerified).toBe(false);
    expect(createRes.body.data.createdByShop).toBe(true);

    // Duplicate phone rejected
    await request(app)
      .post('/api/auth/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ phone: '09876543210', name: 'Duplicate' })
      .expect(409);

    // Admin can list & search customers
    const searchRes = await request(app)
      .get('/api/auth/customers?search=98765')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(searchRes.body.data).toHaveLength(1);

    // Customer claims account via OTP verification
    await request(app)
      .post('/api/auth/send-otp')
      .send({ phone: '9876543210' })
      .expect(200);

    const claimRes = await request(app)
      .post('/api/auth/verify-otp')
      .send({ phone: '9876543210', otp: sentOtp })
      .expect(200);
    expect(claimRes.body.data.user.isVerified).toBe(true);
    const customerToken = claimRes.body.data.accessToken;

    // Customer cannot access admin customer list
    await request(app)
      .get('/api/auth/customers')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(401);

    // Customer cannot view another customer's order
    const otherUser = await UserModel.create({
      phone: '9123456789',
      name: 'Other Buyer',
      language: 'ta',
      isVerified: true,
    });
    const otherOrder = await OrderModel.create({
      orderNumber: 'MB260201002',
      userId: otherUser._id,
      userName: 'Other Buyer',
      userPhone: '9123456789',
      items: [{
        productId: new Types.ObjectId(),
        productName: { ta: 'a', en: 'a' },
        variantId: new Types.ObjectId(),
        variantSize: '100g',
        variantSku: 'SKU-B',
        quantity: 1,
        unitPrice: { amount: 50, currency: 'INR' },
        totalPrice: { amount: 50, currency: 'INR' },
      }],
      subtotal: { amount: 50, currency: 'INR' },
      discount: { amount: 0, currency: 'INR' },
      deliveryCharge: { amount: 0, currency: 'INR' },
      tax: { amount: 0, currency: 'INR' },
      total: { amount: 50, currency: 'INR' },
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: 'pending',
      deliveryType: 'pickup',
      timeline: [],
      verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
    });

    await request(app)
      .get(`/api/orders/${otherOrder.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
  });

  it('revokes admin Bearer and refresh tokens on admin logout and allows re-authentication', async () => {
    const passwordHash = await bcrypt.hash('strongpass123', 4);
    await AdminUserModel.create({
      username: 'revokeadmin',
      email: 'revokeadmin@test.com',
      name: 'Revoke Admin',
      role: 'admin',
      permissions: ['users:read'],
      isActive: true,
      passwordHash,
    });

    // 1. Login and confirm token works
    const login1 = await request(app)
      .post('/api/auth/admin/login')
      .send({ username: 'revokeadmin', password: 'strongpass123' })
      .expect(200);
    const token1 = login1.body.data.accessToken;
    const refresh1 = login1.body.data.refreshToken;

    await request(app)
      .get('/api/auth/customers')
      .set('Authorization', `Bearer ${token1}`)
      .expect(200);

    // 2. Admin logout revokes token1 and refresh1
    await request(app)
      .post('/api/auth/admin/logout')
      .set('Authorization', `Bearer ${token1}`)
      .expect(200);

    // 3. Previously issued Bearer token and refresh token are rejected
    const revokedAccess = await request(app)
      .get('/api/auth/customers')
      .set('Authorization', `Bearer ${token1}`)
      .expect(401);
    expect(revokedAccess.body.error.code).toBe('TOKEN_REVOKED');

    const revokedRefresh = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: refresh1 })
      .expect(401);
    expect(revokedRefresh.body.error.code).toBe('TOKEN_REVOKED');

    // 4. Re-authentication issues a new valid token
    const login2 = await request(app)
      .post('/api/auth/admin/login')
      .send({ username: 'revokeadmin', password: 'strongpass123' })
      .expect(200);
    const token2 = login2.body.data.accessToken;

    await request(app)
      .get('/api/auth/customers')
      .set('Authorization', `Bearer ${token2}`)
      .expect(200);
  });
});
