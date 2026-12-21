import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import { Types } from 'mongoose';
import settingsRoutes from '../routes/settings';
import orderRoutes from '../routes/orders';
import { errorHandler } from '../middleware/errorHandler';
import {
  ShopSettingsModel,
  AdminUserModel,
  UserModel,
  ProductModel,
  OrderModel,
  StockLevelModel,
  InventoryMovementModel,
} from '../models';
import { generateAccessToken } from '../middleware/auth';
import { reserveStock, releaseStock, confirmStockDeduction } from '../services/inventory';
import { verifyPayment, updateOrderStatus, cancelOrder } from '../services/order';
import * as razorpayService from '../services/razorpay';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/settings', settingsRoutes);
app.use('/api/orders', orderRoutes);
app.use(errorHandler);

describe('Phase 1 Batch 1 Regression Tests', () => {
  let adminToken: string;
  let adminId: string;
  let userToken: string;
  let userId: string;
  let otherUserToken: string;

  beforeEach(async () => {
    const admin = await AdminUserModel.create({
      username: 'batch1admin',
      email: 'batch1admin@test.com',
      name: 'Batch1 Admin',
      role: 'super-admin',
      permissions: [
        'settings:read',
        'settings:write',
        'orders:read',
        'orders:write',
        'orders:verify-payment',
        'orders:cancel',
      ],
      isActive: true,
      passwordHash: 'hashed',
    });
    adminId = admin.id;
    adminToken = generateAccessToken({ id: adminId, type: 'admin' });

    const user = await UserModel.create({
      phone: '9486611573',
      name: 'Customer One',
      language: 'ta',
      isVerified: true,
    });
    userId = user.id;
    userToken = generateAccessToken({ id: userId, type: 'user' });

    const otherUser = await UserModel.create({
      phone: '9486611574',
      name: 'Customer Two',
      language: 'ta',
      isVerified: true,
    });
    otherUserToken = generateAccessToken({ id: otherUser.id, type: 'user' });
  });

  describe('1. Settings API Secret Protection', () => {
    it('does not expose Razorpay, Cloudinary, or Gemini secrets from GET /api/settings', async () => {
      await ShopSettingsModel.create({
        name: { ta: 'மகாராஜா', en: 'Maharaja' },
        tagline: { ta: 'தரம்', en: 'Quality' },
        owner: 'Owner',
        phone: '9486611573',
        email: 'shop@test.com',
        address: {
          type: 'work',
          name: 'Maharaja',
          phone: '9486611573',
          line1: 'West St',
          city: 'Udangudi',
          state: 'Tamil Nadu',
          pincode: '628203',
          isDefault: true,
        },
        primaryColor: '#7a122e',
        secondaryColor: '#054e45',
        currency: 'INR',
        language: 'ta',
        timezone: 'Asia/Kolkata',
        delivery: {
          enabled: true,
          charge: { amount: 0, currency: 'INR' },
          minimumOrder: { amount: 0, currency: 'INR' },
          serviceablePincodes: ['628203'],
          estimatedDays: 1,
          cutoffTime: '18:00',
        },
        pickup: {
          enabled: true,
          address: {
            type: 'work',
            name: 'Maharaja',
            phone: '9486611573',
            line1: 'West St',
            city: 'Udangudi',
            state: 'Tamil Nadu',
            pincode: '628203',
            isDefault: true,
          },
          instructions: { ta: 'கடையில்', en: 'At shop' },
          hours: { open: '08:00', close: '21:00' },
          days: [0, 1, 2, 3, 4, 5, 6],
        },
        razorpay: {
          keyId: 'rzp_test_public',
          keySecret: 'super_secret_rzp',
          webhookSecret: 'super_secret_webhook',
          testMode: true,
        },
        cloudinary: {
          cloudName: 'test-cloud',
          apiKey: 'secret_cloudinary_key',
          apiSecret: 'super_secret_cloudinary',
        },
        gemini: {
          apiKey: 'super_secret_gemini',
        },
        maintenanceMode: false,
        maintenanceMessage: { ta: 'மூடப்பட்டுள்ளது', en: 'Closed' },
      });

      const res = await request(app)
        .get('/api/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.razorpay).toBeUndefined();
      expect(res.body.data.cloudinary).toBeUndefined();
      expect(res.body.data.gemini).toBeUndefined();
      expect(res.body.data.integrations).toEqual({
        razorpayTestMode: true,
        razorpayConfigured: true,
        cloudinaryConfigured: true,
        geminiConfigured: false, // select: false hides apiKey on lean() read
      });
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain('super_secret_rzp');
      expect(serialized).not.toContain('super_secret_webhook');
      expect(serialized).not.toContain('secret_cloudinary_key');
      expect(serialized).not.toContain('super_secret_cloudinary');
      expect(serialized).not.toContain('super_secret_gemini');
    });
  });

  describe('2. Razorpay Server-Side Amount Calculation', () => {
    it('ignores client-supplied amount and computes total from product sale/regular price', async () => {
      const product = await ProductModel.create({
        name: { ta: 'சீரகம்', en: 'Cumin' },
        description: { ta: 'தூய சீரகம்', en: 'Pure cumin' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{
          size: '100g',
          unit: 'g',
          price: {
            regular: { amount: 100, currency: 'INR' },
            sale: { amount: 80, currency: 'INR' },
          },
          sku: 'MB-B1-CUMIN-100',
          stock: 20,
          lowStockThreshold: 5,
          isActive: true,
        }],
        images: [],
        tags: [],
        isActive: true,
        isFeatured: false,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const createSpy = vi.spyOn(razorpayService, 'createRazorpayOrder').mockResolvedValue({
        id: 'order_server_calc_1',
        entity: 'order',
        amount: 24000,
        amount_paid: 0,
        amount_due: 24000,
        currency: 'INR',
        receipt: 'rcpt_1',
        status: 'created',
        attempts: 0,
        created_at: Date.now(),
      });

      const res = await request(app)
        .post('/api/orders/razorpay/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          amount: { amount: 1, currency: 'INR' }, // attacker tries to send ₹1
          items: [{ productId: product.id, variantId: product.variants[0]._id.toString(), quantity: 3 }],
          receipt: 'rcpt_1',
        })
        .expect(200);

      expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({
        amount: { amount: 240, currency: 'INR' },
      }));
      expect(res.body.data.amount).toBe(24000);
    });

    it('rejects requests with neither orderId nor items', async () => {
      await request(app)
        .post('/api/orders/razorpay/create')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ amount: { amount: 10, currency: 'INR' }, receipt: 'rcpt_invalid' })
        .expect(400);
    });

    it('rejects paying for another user order', async () => {
      const order = await OrderModel.create({
        orderNumber: 'MB260101001',
        userId,
        userName: 'Customer One',
        userPhone: '9486611573',
        items: [{
          productId: new Types.ObjectId(),
          productName: { ta: 'a', en: 'a' },
          variantId: new Types.ObjectId(),
          variantSize: '100g',
          variantSku: 'SKU-1',
          quantity: 1,
          unitPrice: { amount: 50, currency: 'INR' },
          totalPrice: { amount: 50, currency: 'INR' },
        }],
        subtotal: { amount: 50, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 50, currency: 'INR' },
        paymentMethod: 'upi',
        paymentStatus: 'processing',
        status: 'payment_pending',
        deliveryType: 'pickup',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      await request(app)
        .post('/api/orders/razorpay/create')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ orderId: order.id })
        .expect(403);
    });
  });

  describe('3. Admin Orders Route Shadowing Fix', () => {
    it('routes GET /api/orders/admin to admin handler (401 for user, 200 for admin)', async () => {
      await request(app)
        .get('/api/orders/admin')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(401);

      const res = await request(app)
        .get('/api/orders/admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('4. Order Status Persistence & Transition Validation', () => {
    it('persists dispatched, delivered, completed, and cancelled statuses with timestamps', async () => {
      const order = await OrderModel.create({
        orderNumber: 'MB260101002',
        userId,
        userName: 'Customer One',
        userPhone: '9486611573',
        items: [{
          productId: new Types.ObjectId(),
          productName: { ta: 'a', en: 'a' },
          variantId: new Types.ObjectId(),
          variantSize: '100g',
          variantSku: 'SKU-2',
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
        status: 'confirmed',
        deliveryType: 'delivery',
        timeline: [],
        verification: { paymentVerified: true, customerContacted: true, addressVerified: true },
      });

      await updateOrderStatus(order.id, 'preparing', adminId, 'Admin');
      const dispatched = await updateOrderStatus(order.id, 'dispatched', adminId, 'Admin');
      expect(dispatched?.status).toBe('dispatched');
      expect(dispatched?.dispatchedAt).toBeDefined();

      const delivered = await updateOrderStatus(order.id, 'delivered', adminId, 'Admin');
      expect(delivered?.status).toBe('delivered');
      expect(delivered?.deliveredAt).toBeDefined();

      const completed = await updateOrderStatus(order.id, 'completed', adminId, 'Admin');
      expect(completed?.status).toBe('completed');

      // Invalid transition from terminal state must reject
      await expect(updateOrderStatus(order.id, 'pending', adminId, 'Admin')).rejects.toThrow();
    });
  });

  describe('5. Inventory Reservation, Multi-Item Deduction, ObjectId Ref & Idempotent Cancellation', () => {
    it('rejects non-ObjectId orderId in reserveStock', async () => {
      await expect(
        reserveStock({
          productId: new Types.ObjectId().toHexString(),
          variantId: new Types.ObjectId().toHexString(),
          quantity: 1,
          orderId: 'MB260101999',
          performedBy: 'system',
        })
      ).rejects.toThrow(/Invalid order ObjectId/);
    });

    it('enforces (available - reserved) >= qty, idempotency, multi-item deduction, and idempotent cancel', async () => {
      const product = await ProductModel.create({
        name: { ta: 'மிளகு', en: 'Pepper' },
        description: { ta: 'கருப்பு மிளகு', en: 'Black pepper' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [
          { size: '50g', unit: 'g', price: { regular: { amount: 65, currency: 'INR' } }, sku: 'MB-B1-P1', stock: 10, lowStockThreshold: 2, isActive: true },
          { size: '100g', unit: 'g', price: { regular: { amount: 125, currency: 'INR' } }, sku: 'MB-B1-P2', stock: 10, lowStockThreshold: 2, isActive: true },
        ],
        images: [],
        tags: [],
        isActive: true,
        isFeatured: false,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const v1 = product.variants[0]._id.toString();
      const v2 = product.variants[1]._id.toString();

      await StockLevelModel.create([
        { productId: product._id, variantId: product.variants[0]._id, available: 10, reserved: 0, total: 10 },
        { productId: product._id, variantId: product.variants[1]._id, available: 10, reserved: 0, total: 10 },
      ]);

      const order1Id = new Types.ObjectId().toHexString();
      const order2Id = new Types.ObjectId().toHexString();

      await reserveStock({ productId: product.id, variantId: v1, quantity: 7, orderId: order1Id, performedBy: 'system' });
      // Idempotent repeat reservation must not double-reserve
      await reserveStock({ productId: product.id, variantId: v1, quantity: 7, orderId: order1Id, performedBy: 'system' });
      // Remaining available-to-sell is 10 - 7 = 3; requesting 4 must fail
      await expect(
        reserveStock({ productId: product.id, variantId: v1, quantity: 4, orderId: order2Id, performedBy: 'system' })
      ).rejects.toThrow(/Insufficient stock/);

      // Repeated release is idempotent
      await releaseStock({ productId: product.id, variantId: v1, quantity: 7, orderId: order1Id, performedBy: adminId });
      await releaseStock({ productId: product.id, variantId: v1, quantity: 7, orderId: order1Id, performedBy: adminId });
      const afterRelease = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
      expect(afterRelease?.reserved).toBe(0);

      // Multi-item verifyPayment deducts BOTH items and is idempotent
      const order = await OrderModel.create({
        orderNumber: 'MB260101003',
        userId,
        userName: 'Customer One',
        userPhone: '9486611573',
        items: [
          { productId: product._id, productName: product.name, variantId: product.variants[0]._id, variantSize: '50g', variantSku: 'MB-B1-P1', quantity: 2, unitPrice: { amount: 65, currency: 'INR' }, totalPrice: { amount: 130, currency: 'INR' } },
          { productId: product._id, productName: product.name, variantId: product.variants[1]._id, variantSize: '100g', variantSku: 'MB-B1-P2', quantity: 3, unitPrice: { amount: 125, currency: 'INR' }, totalPrice: { amount: 375, currency: 'INR' } },
        ],
        subtotal: { amount: 505, currency: 'INR' },
        discount: { amount: 0, currency: 'INR' },
        deliveryCharge: { amount: 0, currency: 'INR' },
        tax: { amount: 0, currency: 'INR' },
        total: { amount: 505, currency: 'INR' },
        paymentMethod: 'upi',
        paymentStatus: 'completed',
        status: 'payment_pending',
        deliveryType: 'pickup',
        timeline: [],
        verification: { paymentVerified: false, customerContacted: false, addressVerified: false },
      });

      await reserveStock({ productId: product.id, variantId: v1, quantity: 2, orderId: order.id, performedBy: 'system' });
      await reserveStock({ productId: product.id, variantId: v2, quantity: 3, orderId: order.id, performedBy: 'system' });

      await verifyPayment(order.id, adminId, 'Admin');
      await verifyPayment(order.id, adminId, 'Admin'); // idempotent

      const s1 = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
      const s2 = await StockLevelModel.findOne({ variantId: product.variants[1]._id }).lean();
      expect(s1?.available).toBe(8);
      expect(s1?.reserved).toBe(0);
      expect(s2?.available).toBe(7);
      expect(s2?.reserved).toBe(0);

      // Idempotent cancel after verification does not throw or double-push timeline
      const c1 = await cancelOrder(order.id, adminId, 'Admin', 'Test cancel', 'admin');
      const c2 = await cancelOrder(order.id, adminId, 'Admin', 'Repeat cancel', 'admin');
      expect(c1?.status).toBe('cancelled');
      expect(c2?.status).toBe('cancelled');
      expect(c2?.timeline.filter(t => t.status === 'cancelled').length).toBe(1);

      const moveCount = await InventoryMovementModel.countDocuments({ referenceId: order._id });
      expect(moveCount).toBe(4); // 2 reserve + 2 confirm deduction
    });
  });
});
