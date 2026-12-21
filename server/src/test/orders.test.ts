import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import orderRoutes from '../routes/orders';
import { OrderModel, ProductModel, UserModel, StockLevelModel } from '../models';
import { generateAccessToken, generateRefreshToken } from '../middleware/auth';
import { AdminUserModel } from '../models';
import * as razorpayService from '../services/razorpay';
import { env } from '../config/env';
import { AppError, errorHandler } from '../middleware/errorHandler';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/orders', orderRoutes);
app.use(errorHandler);

describe('Orders', () => {
  let userToken: string;
  let adminToken: string;
  let userId: string;
  let productId: string;
  let variantId: string;

  beforeEach(async () => {
    await OrderModel.deleteMany({});
    await ProductModel.deleteMany({});
    await StockLevelModel.deleteMany({});
    await UserModel.deleteMany({});
    await AdminUserModel.deleteMany({});

    vi.spyOn(razorpayService, 'createRazorpayOrder').mockResolvedValue({
      id: 'order_mock_123',
      entity: 'order',
      amount: 10000,
      amount_paid: 0,
      amount_due: 10000,
      currency: 'INR',
      receipt: 'test_receipt',
      status: 'created',
      attempts: 0,
      created_at: Date.now(),
    });

    const user = await UserModel.create({
      phone: '9486611573',
      name: 'Test Customer',
      language: 'ta',
      isVerified: true,
    });
    userId = user.id;
    userToken = generateAccessToken({ id: userId, type: 'user' });

    const admin = await AdminUserModel.create({
      username: 'admin',
      email: 'admin@test.com',
      name: 'Admin User',
      role: 'super-admin',
      permissions: ['orders:read', 'orders:write', 'orders:verify-payment', 'orders:contact-customer', 'orders:verify-address', 'orders:confirm', 'orders:dispatch', 'orders:deliver', 'orders:cancel'],
      isActive: true,
      passwordHash: 'hashed',
    });
    adminToken = generateAccessToken({ id: admin.id, type: 'admin' });

    const product = await ProductModel.create({
      name: { ta: 'தேங்காய்', en: 'Coconut' },
      description: { ta: 'தூய தேங்காய்', en: 'Pure coconut' },
      category: 'spices',
      brand: 'Maharaja Brands',
      variants: [{
        size: '500g',
        unit: 'g',
        price: { regular: { amount: 50, currency: 'INR' } },
        sku: 'MB-SPI-001',
        stock: 100,
        lowStockThreshold: 10,
        isActive: true,
      }],
      images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }],
      tags: ['spices'],
      isActive: true,
      isFeatured: true,
      sortOrder: 0,
      createdBy: 'system',
      updatedBy: 'system',
    });
    productId = product.id;
    variantId = product.variants[0]._id.toString();

    await StockLevelModel.create({
      productId: product._id,
      variantId: product.variants[0]._id,
      available: 100,
      reserved: 0,
      total: 100,
    });
  });

  describe('POST /api/orders/razorpay/create', () => {
    it('should create Razorpay order using server-calculated amount from items', async () => {
      const res = await request(app)
        .post('/api/orders/razorpay/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ items: [{ productId, variantId, quantity: 2 }], receipt: 'test_receipt' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.orderId).toBeDefined();
      expect(res.body.data.amount).toBe(10000); // 2 * ₹50 = ₹100 = 10000 paise
      expect(res.body.data.currency).toBe('INR');
    });
  });

  describe('POST /api/orders (place order)', () => {
    it('should place order with COD payment', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          items: [{ productId, variantId, quantity: 2 }],
          deliveryType: 'delivery',
          deliveryAddress: {
            type: 'home',
            name: 'Test Customer',
            phone: '9486611573',
            line1: '123 Main St',
            city: 'Udangudi',
            state: 'Tamil Nadu',
            pincode: '628203',
          },
          paymentMethod: 'cod',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.orderNumber).toBeDefined();
      expect(res.body.data.status).toBe('pending');
      expect(res.body.data.paymentMethod).toBe('cod');
      expect(res.body.data.total.amount).toBe(100);
    });

    it('should place order with UPI payment', async () => {
      const razorpayOrder = await razorpayService.createRazorpayOrder({ amount: { amount: 100, currency: 'INR' }, receipt: 'test' });

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          items: [{ productId, variantId, quantity: 1 }],
          deliveryType: 'pickup',
          pickupAddress: {
            type: 'work',
            name: 'Maharaja Brands',
            phone: '9486611573',
            line1: 'Door No: 2/49, West Street',
            city: 'Udangudi',
            state: 'Tamil Nadu',
            pincode: '628203',
          },
          paymentMethod: 'upi',
          razorpayOrderId: razorpayOrder.id,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('payment_pending');
      expect(res.body.data.razorpayOrderId).toBe(razorpayOrder.id);
    });

    it('should reject order with insufficient stock', async () => {
      await StockLevelModel.findOneAndUpdate(
        { productId, variantId },
        { $set: { available: 5, reserved: 0, total: 5 } }
      );

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          items: [{ productId, variantId, quantity: 10 }],
          deliveryType: 'delivery',
          deliveryAddress: {
            type: 'home',
            name: 'Test Customer',
            phone: '9486611573',
            line1: '123 Main St',
            city: 'Udangudi',
            state: 'Tamil Nadu',
            pincode: '628203',
          },
          paymentMethod: 'cod',
        })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('OUT_OF_STOCK');
    });

    it('should reject order without auth', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({ items: [{ productId, variantId, quantity: 1 }] })
        .expect(401);

      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/orders/razorpay/verify', () => {
    it('should verify Razorpay payment signature', async () => {
      const razorpayOrder = await razorpayService.createRazorpayOrder({ amount: { amount: 100, currency: 'INR' }, receipt: 'test' });

      const order = await OrderModel.create({
        orderNumber: 'MB240101001',
        userId,
        userName: 'Test Customer',
        userPhone: '9486611573',
        items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'upi',
        paymentStatus: 'processing',
        razorpayOrderId: razorpayOrder.id,
        status: 'payment_pending',
        deliveryType: 'pickup',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      const paymentId = 'pay_test123';
      const body = `${razorpayOrder.id}|${paymentId}`;
      const signature = crypto
        .createHmac('sha256', env.razorpay.keySecret || 'rzp_test_secret')
        .update(body)
        .digest('hex');

      const res = await request(app)
        .post('/api/orders/razorpay/verify')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          razorpayOrderId: razorpayOrder.id,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
        })
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/orders', () => {
    it('should list user orders', async () => {
      await OrderModel.create({
        orderNumber: 'MB240101001',
        userId,
        userName: 'Test Customer',
        userPhone: '9486611573',
        items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        status: 'pending',
        deliveryType: 'delivery',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      const res = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe('GET /api/orders/:id', () => {
    it('should return order details for owner', async () => {
      const order = await OrderModel.create({
        orderNumber: 'MB240101001',
        userId,
        userName: 'Test Customer',
        userPhone: '9486611573',
        items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        status: 'pending',
        deliveryType: 'delivery',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      const res = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(order.id);
    });

    it('should reject access to other user order', async () => {
      const otherUser = await UserModel.create({
        phone: '9876543210',
        name: 'Other User',
        language: 'ta',
        isVerified: true,
      });

      const order = await OrderModel.create({
        orderNumber: 'MB240101002',
        userId: otherUser.id,
        userName: 'Other User',
        userPhone: '9876543210',
        items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        status: 'pending',
        deliveryType: 'delivery',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      const res = await request(app)
        .get(`/api/orders/${order.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('DELETE /api/orders/:id (user cancel)', () => {
    it('should cancel pending order', async () => {
      await StockLevelModel.findOneAndUpdate(
        { productId, variantId },
        { $set: { available: 100, reserved: 1, total: 100 } }
      );

      const order = await OrderModel.create({
        orderNumber: 'MB240101001',
        userId,
        userName: 'Test Customer',
        userPhone: '9486611573',
        items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        status: 'pending',
        deliveryType: 'delivery',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      const res = await request(app)
        .delete(`/api/orders/${order.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Changed mind' })
        .expect(200);

      expect(res.body.success).toBe(true);

      const cancelled = await OrderModel.findById(order.id);
      expect(cancelled?.status).toBe('cancelled');
    });

    it('should reject cancellation of delivered order', async () => {
      const order = await OrderModel.create({
        orderNumber: 'MB240101001',
        userId,
        userName: 'Test Customer',
        userPhone: '9486611573',
        items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'cod',
        paymentStatus: 'completed',
        status: 'delivered',
        deliveryType: 'delivery',
        timeline: [],
        verification: { paymentVerified: true, customerContacted: true, addressVerified: true },
      });

      const res = await request(app)
        .delete(`/api/orders/${order.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_STATUS');
    });
  });

  describe('Admin order endpoints', () => {
    describe('GET /api/orders/admin', () => {
      it('should list all orders for admin', async () => {
        await OrderModel.create([
          { orderNumber: 'MB240101001', userId, userName: 'Test Customer', userPhone: '9486611573', items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }], subtotal: { amount: 50, currency: 'INR' }, discount: { amount: 0, currency: 'INR' }, deliveryCharge: { amount: 0, currency: 'INR' }, tax: { amount: 0, currency: 'INR' }, total: { amount: 50, currency: 'INR' }, paymentMethod: 'cod', paymentStatus: 'pending', status: 'pending', deliveryType: 'delivery', timeline: [], verification: { paymentVerified: false, customerContacted: false, addressVerified: false } },
          { orderNumber: 'MB240101002', userId, userName: 'Test Customer', userPhone: '9486611573', items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 2, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 100, currency: 'INR' } }], subtotal: { amount: 100, currency: 'INR' }, discount: { amount: 0, currency: 'INR' }, deliveryCharge: { amount: 0, currency: 'INR' }, tax: { amount: 0, currency: 'INR' }, total: { amount: 100, currency: 'INR' }, paymentMethod: 'upi', paymentStatus: 'completed', status: 'confirmed', deliveryType: 'pickup', timeline: [], verification: { paymentVerified: true, customerContacted: true, addressVerified: true } },
        ]);

        const res = await request(app)
          .get('/api/orders/admin')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(res.body.success).toBe(true);
        expect(res.body.data).toHaveLength(2);
        expect(res.body.meta.total).toBe(2);
      });
    });

    describe('POST /api/orders/admin/:id/verify', () => {
      it('should verify payment', async () => {
        await StockLevelModel.findOneAndUpdate(
          { productId, variantId },
          { $set: { available: 100, reserved: 1, total: 100 } }
        );

        const order = await OrderModel.create({
          orderNumber: 'MB240101001',
          userId,
          userName: 'Test Customer',
          userPhone: '9486611573',
          items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
          subtotal: { amount: 50, currency: 'INR' },
          discount: { amount: 0, currency: 'INR' },
          deliveryCharge: { amount: 0, currency: 'INR' },
          tax: { amount: 0, currency: 'INR' },
          total: { amount: 50, currency: 'INR' },
          paymentMethod: 'upi',
          paymentStatus: 'completed',
          status: 'payment_pending',
          deliveryType: 'pickup',
          timeline: [],
          verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
        });

        const res = await request(app)
          .post(`/api/orders/admin/${order.id}/verify`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ action: 'verify-payment' })
          .expect(200);

        expect(res.body.success).toBe(true);
        expect(res.body.data.verification.paymentVerified).toBe(true);
        expect(res.body.data.status).toBe('payment_verified');
      });

      it('should contact customer', async () => {
        const order = await OrderModel.create({
          orderNumber: 'MB240101001',
          userId,
          userName: 'Test Customer',
          userPhone: '9486611573',
          items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
          subtotal: { amount: 50, currency: 'INR' },
          discount: { amount: 0, currency: 'INR' },
          deliveryCharge: { amount: 0, currency: 'INR' },
          tax: { amount: 0, currency: 'INR' },
          total: { amount: 50, currency: 'INR' },
          paymentMethod: 'upi',
          paymentStatus: 'completed',
          status: 'payment_verified',
          deliveryType: 'pickup',
          timeline: [],
          verification: { paymentVerified: true, customerContacted: false, addressVerified: false },
        });

        const res = await request(app)
          .post(`/api/orders/admin/${order.id}/verify`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ action: 'contact-customer' })
          .expect(200);

        expect(res.body.success).toBe(true);
        expect(res.body.data.verification.customerContacted).toBe(true);
      });

      it('should confirm order only after all verifications', async () => {
        const order = await OrderModel.create({
          orderNumber: 'MB240101001',
          userId,
          userName: 'Test Customer',
          userPhone: '9486611573',
          items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
          subtotal: { amount: 50, currency: 'INR' },
          discount: { amount: 0, currency: 'INR' },
          deliveryCharge: { amount: 0, currency: 'INR' },
          tax: { amount: 0, currency: 'INR' },
          total: { amount: 50, currency: 'INR' },
          paymentMethod: 'upi',
          paymentStatus: 'completed',
          status: 'address_verified',
          deliveryType: 'pickup',
          timeline: [],
          verification: { paymentVerified: true, customerContacted: true, addressVerified: true },
        });

        const res = await request(app)
          .post(`/api/orders/admin/${order.id}/verify`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ action: 'confirm' })
          .expect(200);

        expect(res.body.success).toBe(true);
        expect(res.body.data.status).toBe('confirmed');
      });

      it('should reject confirm without all verifications', async () => {
        const order = await OrderModel.create({
          orderNumber: 'MB240101001',
          userId,
          userName: 'Test Customer',
          userPhone: '9486611573',
          items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
          subtotal: { amount: 50, currency: 'INR' },
          discount: { amount: 0, currency: 'INR' },
          deliveryCharge: { amount: 0, currency: 'INR' },
          tax: { amount: 0, currency: 'INR' },
          total: { amount: 50, currency: 'INR' },
          paymentMethod: 'upi',
          paymentStatus: 'completed',
          status: 'payment_verified',
          deliveryType: 'pickup',
          timeline: [],
          verification: { paymentVerified: true, customerContacted: false, addressVerified: false },
        });

        const res = await request(app)
          .post(`/api/orders/admin/${order.id}/verify`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ action: 'confirm' })
          .expect(400);

        expect(res.body.success).toBe(false);
        expect(res.body.error.message).toContain('All verifications');
      });
    });

    describe('PATCH /api/orders/admin/:id/status', () => {
      it('should update order status', async () => {
        const order = await OrderModel.create({
          orderNumber: 'MB240101001',
          userId,
          userName: 'Test Customer',
          userPhone: '9486611573',
          items: [{ productId, productName: { ta: 'தேங்காய்', en: 'Coconut' }, variantId, variantSize: '500g', variantSku: 'MB-SPI-001', quantity: 1, unitPrice: { amount: 50, currency: 'INR' }, totalPrice: { amount: 50, currency: 'INR' } }],
          subtotal: { amount: 50, currency: 'INR' },
          discount: { amount: 0, currency: 'INR' },
          deliveryCharge: { amount: 0, currency: 'INR' },
          tax: { amount: 0, currency: 'INR' },
          total: { amount: 50, currency: 'INR' },
          paymentMethod: 'cod',
          paymentStatus: 'completed',
          status: 'preparing',
          deliveryType: 'delivery',
          timeline: [],
          verification: { paymentVerified: true, customerContacted: true, addressVerified: true },
        });

        const res = await request(app)
          .patch(`/api/orders/admin/${order.id}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ status: 'dispatched', note: 'Dispatched via courier' })
          .expect(200);

        expect(res.body.success).toBe(true);
        expect(res.body.data.status).toBe('dispatched');
      });
    });
  });
});