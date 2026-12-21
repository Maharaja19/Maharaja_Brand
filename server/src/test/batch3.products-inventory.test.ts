import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import { Types } from 'mongoose';
import productRoutes from '../routes/products';
import inventoryRoutes from '../routes/inventory';
import orderRoutes from '../routes/orders';
import { errorHandler } from '../middleware/errorHandler';
import { AdminUserModel, UserModel, OrderModel, ProductModel, StockLevelModel, InventoryMovementModel } from '../models';
import { generateAccessToken } from '../middleware/auth';
import { adjustStock, reserveStock } from '../services/inventory';

const app = express();
app.use(express.json());
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);
app.use(errorHandler);

describe('Phase 1 Batch 3 — Products, Wholesale Packaging & Inventory Consistency', () => {
  let adminToken: string;
  let adminId: string;

  beforeEach(async () => {
    const admin = await AdminUserModel.create({
      username: 'b3admin',
      email: 'b3admin@test.com',
      name: 'Batch3 Admin',
      role: 'super-admin',
      permissions: ['products:read', 'products:write', 'products:delete', 'inventory:read', 'inventory:write', 'orders:verify-payment'],
      isActive: true,
      passwordHash: 'hashed',
    });
    adminId = admin.id;
    adminToken = generateAccessToken({ id: adminId, type: 'admin', tokenVersion: 0 });
  });

  it('strips internal createdBy/updatedBy fields from public product APIs', async () => {
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: { ta: 'சீரகம்', en: 'Seeragam' },
        description: { ta: 'தூய சீரகம்', en: 'Pure cumin seeds' },
        category: 'spices',
        brand: 'Maharaja Brands',
        sellingMethod: 'both',
        stockUnit: 'g',
        packagingOptions: [
          { size: '50g', weightValue: 50, unit: 'g', price: { amount: 28, currency: 'INR' }, isActive: true },
          { size: '100g', weightValue: 100, unit: 'g', price: { amount: 56, currency: 'INR' }, isActive: true },
          { size: '250g', weightValue: 250, unit: 'g', price: { amount: 140, currency: 'INR' }, isActive: true },
          { size: '500g', weightValue: 500, unit: 'g', price: { amount: 275, currency: 'INR' }, isActive: true },
        ],
        variants: [{
          size: '100g',
          unit: 'g',
          price: { regular: { amount: 56, currency: 'INR' }, sale: { amount: 52, currency: 'INR' } },
          sku: 'MB-B3-SEER-100',
          stock: 5000,
          lowStockThreshold: 500,
          isActive: true,
        }],
      })
      .expect(201);

    const productId = createRes.body.data.id;

    const publicRes = await request(app)
      .get(`/api/products/${productId}`)
      .expect(200);

    expect(publicRes.body.data.createdBy).toBeUndefined();
    expect(publicRes.body.data.updatedBy).toBeUndefined();
    expect(publicRes.body.data.name.en).toBe('Seeragam');
    expect(publicRes.body.data.sellingMethod).toBe('both');
  });

  it('validates single, mixed, and invalid wholesale packaging breakdowns (stock consumed in weight, not packet count)', async () => {
    const product = await ProductModel.create({
      name: { ta: 'பொட்டுக்கடலை', en: 'Fried Gram' },
      description: { ta: 'தூய பொட்டுக்கடலை', en: 'Pure fried gram' },
      category: 'pulses',
      brand: 'Maharaja Brands',
      sellingMethod: 'both',
      stockUnit: 'g',
      packagingOptions: [
        { size: '50g', weightValue: 50, unit: 'g', price: { amount: 10, currency: 'INR' }, isActive: true },
        { size: '100g', weightValue: 100, unit: 'g', price: { amount: 20, currency: 'INR' }, isActive: true },
        { size: '250g', weightValue: 250, unit: 'g', price: { amount: 48, currency: 'INR' }, isActive: true },
        { size: '500g', weightValue: 500, unit: 'g', price: { amount: 95, currency: 'INR' }, isActive: true },
      ],
      variants: [{
        size: 'bulk',
        unit: 'g',
        price: { regular: { amount: 190, currency: 'INR' } },
        sku: 'MB-B3-POTTU-BULK',
        stock: 10000,
        lowStockThreshold: 1000,
        isActive: true,
      }],
      images: [],
      tags: [],
      isActive: true,
      isFeatured: false,
      sortOrder: 0,
      createdBy: adminId,
      updatedBy: adminId,
    });

    // 1 kg = 20 x 50g -> consumes 1000g, packet count = 20
    const res50 = await request(app)
      .post(`/api/products/${product.id}/validate-packaging`)
      .send({
        requestedTotalValue: 1,
        requestedUnit: 'kg',
        breakdown: [{ size: '50g', packetCount: 20 }],
      })
      .expect(200);
    expect(res50.body.data.totalPacketCount).toBe(20);
    expect(res50.body.data.stockQuantityToConsume).toBe(1000);
    expect(res50.body.data.stockUnit).toBe('g');

    // Mixed: 1 kg = 1 x 500g + 2 x 250g -> consumes 1000g, packet count = 3
    const resMixed = await request(app)
      .post(`/api/products/${product.id}/validate-packaging`)
      .send({
        requestedTotalValue: 1,
        requestedUnit: 'kg',
        breakdown: [
          { size: '500g', packetCount: 1 },
          { size: '250g', packetCount: 2 },
        ],
      })
      .expect(200);
    expect(resMixed.body.data.totalPacketCount).toBe(3);
    expect(resMixed.body.data.stockQuantityToConsume).toBe(1000);

    // Invalid total mismatch: 1 kg != 9 x 100g
    const resBad = await request(app)
      .post(`/api/products/${product.id}/validate-packaging`)
      .send({
        requestedTotalValue: 1,
        requestedUnit: 'kg',
        breakdown: [{ size: '100g', packetCount: 9 }],
      })
      .expect(400);
    expect(resBad.body.error.code).toBe('PACKAGING_TOTAL_MISMATCH');

    // Invalid packet size not configured
    const resUnconfigured = await request(app)
      .post(`/api/products/${product.id}/validate-packaging`)
      .send({
        requestedTotalValue: 1,
        requestedUnit: 'kg',
        breakdown: [{ size: '1kg', packetCount: 1 }],
      })
      .expect(400);
    expect(resUnconfigured.body.error.code).toBe('INVALID_PACK_SIZE');
  });

  it('keeps StockLevelModel and ProductModel.variants[].stock consistent, prevents negative stock & duplicate movements', async () => {
    const product = await ProductModel.create({
      name: { ta: 'கடுகு', en: 'Mustard' },
      description: { ta: 'தூய கடுகு', en: 'Pure mustard' },
      category: 'spices',
      brand: 'Maharaja Brands',
      variants: [{
        size: '100g',
        unit: 'g',
        price: { regular: { amount: 20, currency: 'INR' } },
        sku: 'MB-B3-KADUGU-100',
        stock: 10,
        lowStockThreshold: 5,
        isActive: true,
      }],
      images: [],
      tags: [],
      isActive: true,
      isFeatured: false,
      sortOrder: 0,
      createdBy: adminId,
      updatedBy: adminId,
    });

    // syncStockFromVariants uses _id safely on .lean()
    const syncRes = await request(app)
      .get('/api/inventory/sync')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(syncRes.body.data.synced).toBe(1);

    const variantId = product.variants[0]._id.toString();
    const refId = new Types.ObjectId().toHexString();

    // Duplicate adjustment with same referenceId only applies once
    await adjustStock({
      productId: product.id,
      variantId,
      quantity: 5,
      type: 'in',
      reason: 'Purchase batch #1',
      referenceType: 'purchase',
      referenceId: refId,
      performedBy: adminId,
    });
    await adjustStock({
      productId: product.id,
      variantId,
      quantity: 5,
      type: 'in',
      reason: 'Purchase batch #1',
      referenceType: 'purchase',
      referenceId: refId,
      performedBy: adminId,
    });

    const slAfterIn = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
    const prodAfterIn = await ProductModel.findById(product._id).lean();
    expect(slAfterIn?.available).toBe(15);
    expect(slAfterIn?.total).toBe(15);
    expect(prodAfterIn?.variants[0].stock).toBe(15);
    expect(await InventoryMovementModel.countDocuments({ referenceId: new Types.ObjectId(refId) })).toBe(1);

    // Reserve 10, leaving only 5 unreserved -> deducting 6 must fail
    await reserveStock({
      productId: product.id,
      variantId,
      quantity: 10,
      orderId: new Types.ObjectId().toHexString(),
      performedBy: adminId,
    });

    await expect(
      adjustStock({
        productId: product.id,
        variantId,
        quantity: 6,
        type: 'waste',
        reason: 'Damaged pack',
        performedBy: adminId,
      })
    ).rejects.toThrow(/Insufficient unreserved stock/);

    // Deducting 5 succeeds and syncs ProductModel
    await adjustStock({
      productId: product.id,
      variantId,
      quantity: 5,
      type: 'waste',
      reason: 'Damaged pack',
      performedBy: adminId,
    });
    const slAfterWaste = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
    const prodAfterWaste = await ProductModel.findById(product._id).lean();
    expect(slAfterWaste?.available).toBe(10);
    expect(prodAfterWaste?.variants[0].stock).toBe(10);
  });

  it('reports Cloudinary configuration status safely without exposing secrets', async () => {
    const res = await request(app)
      .get('/api/products/images/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.provider).toBe('cloudinary');
    expect(typeof res.body.data.configured).toBe('boolean');
    expect(res.body.data.apiSecret).toBeUndefined();
    expect(res.body.data.apiKey).toBeUndefined();
  });

  it('integrates wholesale packaging into checkout: reserves, deducts, and releases actual weight (never packet count)', async () => {
    const user = await UserModel.create({
      phone: '9486611573',
      name: 'Wholesale Buyer',
      language: 'ta',
      isVerified: true,
    });
    const userToken = generateAccessToken({ id: user.id, type: 'user', tokenVersion: 0 });

    const product = await ProductModel.create({
      name: { ta: 'சோம்பு', en: 'Sombu' },
      description: { ta: 'தூய சோம்பு', en: 'Pure fennel seeds' },
      category: 'spices',
      brand: 'Maharaja Brands',
      sellingMethod: 'both',
      stockUnit: 'g',
      packagingOptions: [
        { size: '100g', weightValue: 100, unit: 'g', price: { amount: 40, currency: 'INR' }, isActive: true },
        { size: '250g', weightValue: 250, unit: 'g', price: { amount: 95, currency: 'INR' }, isActive: true },
        { size: '500g', weightValue: 500, unit: 'g', price: { amount: 185, currency: 'INR' }, isActive: true },
      ],
      variants: [{
        size: 'bulk',
        unit: 'g',
        price: { regular: { amount: 370, currency: 'INR' } },
        sku: 'MB-B3-SOMBU-BULK',
        stock: 5000,
        lowStockThreshold: 500,
        isActive: true,
      }],
      images: [],
      tags: [],
      isActive: true,
      isFeatured: false,
      sortOrder: 0,
      createdBy: adminId,
      updatedBy: adminId,
    });

    const variantId = product.variants[0]._id.toString();
    await StockLevelModel.create({
      productId: product._id,
      variantId: product.variants[0]._id,
      available: 5000,
      reserved: 0,
      total: 5000,
    });

    // 1. Place mixed-pack order: 1 kg = 1 x 500g (₹185) + 2 x 250g (₹190) = ₹375
    // Attempt to spoof stockQuantityToConsume: 1 -> server MUST ignore and reserve 1000g
    const order1Res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{
          productId: product.id,
          variantId,
          quantity: 1,
          stockQuantityToConsume: 1,
          packaging: {
            requestedTotalValue: 1,
            requestedUnit: 'kg',
            breakdown: [
              { size: '500g', packetCount: 1 },
              { size: '250g', packetCount: 2 },
            ],
          },
        }],
        deliveryType: 'pickup',
        paymentMethod: 'upi',
      })
      .expect(201);

    const savedItem = order1Res.body.data.items[0];
    expect(order1Res.body.data.total.amount).toBe(375);
    expect(savedItem.requestedTotalValue).toBe(1);
    expect(savedItem.requestedUnit).toBe('kg');
    expect(savedItem.totalPacketCount).toBe(3);
    expect(savedItem.stockUnit).toBe('g');
    expect(savedItem.stockQuantityToConsume).toBe(1000);
    expect(savedItem.packagingBreakdown).toHaveLength(2);

    const afterReserve = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
    expect(afterReserve?.available).toBe(5000);
    expect(afterReserve?.reserved).toBe(1000); // 1000g, NOT 3 packets

    // 2. Payment verification deducts 1000g and syncs ProductModel.variants[0].stock
    const order1Id = order1Res.body.data.id;
    await request(app)
      .post(`/api/orders/admin/${order1Id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'verify-payment' })
      .expect(200);

    const afterDeduct = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
    const prodAfterDeduct = await ProductModel.findById(product._id).lean();
    expect(afterDeduct?.available).toBe(4000);
    expect(afterDeduct?.reserved).toBe(0);
    expect(prodAfterDeduct?.variants[0].stock).toBe(4000);

    // 3. Second order (2 kg = 20 x 100g) reserves 2000g and cancellation releases exact 2000g
    const order2Res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{
          productId: product.id,
          variantId,
          quantity: 1,
          packaging: {
            requestedTotalValue: 2,
            requestedUnit: 'kg',
            breakdown: [{ size: '100g', packetCount: 20 }],
          },
        }],
        deliveryType: 'pickup',
        paymentMethod: 'cod',
      })
      .expect(201);

    const afterReserve2 = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
    expect(afterReserve2?.reserved).toBe(2000);

    await request(app)
      .delete(`/api/orders/${order2Res.body.data.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reason: 'Changed mind' })
      .expect(200);

    const afterCancel2 = await StockLevelModel.findOne({ variantId: product.variants[0]._id }).lean();
    expect(afterCancel2?.available).toBe(4000);
    expect(afterCancel2?.reserved).toBe(0);
  });

  it('validates product image upload config, magic bytes, and authorization', async () => {
    const product = await ProductModel.create({
      name: { ta: 'சீரகம்', en: 'Cumin' },
      description: { ta: 'சீரகம்', en: 'Cumin seeds' },
      category: 'spices',
      createdBy: adminId,
      updatedBy: adminId,
      variants: [{
        size: '100g',
        unit: 'g',
        sku: 'CUM-IMG-100G',
        price: { regular: { amount: 60, currency: 'INR' } },
        stock: 10,
        isActive: true,
      }],
      isActive: true,
    });

    const customerToken = generateAccessToken({ id: new Types.ObjectId().toHexString(), type: 'user', tokenVersion: 0 });

    // Customer blocked (401)
    await request(app)
      .post(`/api/products/${product.id}/images`)
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Content-Type', 'image/png')
      .send(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))
      .expect(401);

    // Unconfigured Cloudinary returns 503 CLOUDINARY_NOT_CONFIGURED
    const { env } = await import('../config/env');
    const prevCloud = { ...env.cloudinary };
    env.cloudinary.cloudName = '';
    env.cloudinary.apiKey = '';
    env.cloudinary.apiSecret = '';

    await request(app)
      .post(`/api/products/${product.id}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'image/png')
      .send(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))
      .expect(503);

    // When configured, spoofed magic bytes are rejected (400)
    env.cloudinary.cloudName = 'test-cloud';
    env.cloudinary.apiKey = 'test-key';
    env.cloudinary.apiSecret = 'test-secret';

    await request(app)
      .post(`/api/products/${product.id}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'image/png')
      .send(Buffer.from('not-actually-a-png-file'))
      .expect(400);

    env.cloudinary.cloudName = prevCloud.cloudName;
    env.cloudinary.apiKey = prevCloud.apiKey;
    env.cloudinary.apiSecret = prevCloud.apiSecret;
  });
});
