import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import cartRoutes from '../routes/cart';
import { CartModel, ProductModel, UserModel } from '../models';
import { generateAccessToken } from '../middleware/auth';
import { errorHandler } from '../middleware/errorHandler';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/cart', cartRoutes);
app.use(errorHandler);

describe('Cart', () => {
  let userToken: string;
  let userId: string;
  let productId: string;
  let variantId: string;

  beforeEach(async () => {
    await CartModel.deleteMany({});
    await ProductModel.deleteMany({});
    await UserModel.deleteMany({});

    const user = await UserModel.create({
      phone: '9486611573',
      name: 'Test Customer',
      language: 'ta',
      isVerified: true,
    });
    userId = user.id;
    userToken = generateAccessToken({ id: userId, type: 'user' });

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
  });

  describe('GET /api/cart', () => {
    it('should return empty cart for new user', async () => {
      const res = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(0);
      expect(res.body.data.itemCount).toBe(0);
      expect(res.body.data.subtotal.amount).toBe(0);
    });

    it('should return cart with items', async () => {
      await CartModel.create({
        userId,
        items: [{ productId, variantId, quantity: 2, addedAt: new Date() }],
      });

      const res = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].quantity).toBe(2);
      expect(res.body.data.itemCount).toBe(2);
      expect(res.body.data.subtotal.amount).toBe(100);
    });

    it('should filter out inactive products', async () => {
      const inactiveProduct = await ProductModel.create({
        name: { ta: 'பழைய பொருள்', en: 'Old Product' },
        description: { ta: '...', en: '...' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{
          size: '100g',
          unit: 'g',
          price: { regular: { amount: 30, currency: 'INR' } },
          sku: 'MB-SPI-OLD',
          stock: 50,
          lowStockThreshold: 5,
          isActive: false,
        }],
        images: [{ url: '/old.jpg', alt: 'Old', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: false,
        isFeatured: false,
        sortOrder: 1,
        createdBy: 'system',
        updatedBy: 'system',
      });
      const inactiveVariantId = inactiveProduct.variants[0]._id.toString();

      await CartModel.create({
        userId,
        items: [
          { productId, variantId, quantity: 1, addedAt: new Date() },
          { productId: inactiveProduct.id, variantId: inactiveVariantId, quantity: 1, addedAt: new Date() },
        ],
      });

      const res = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.data.items).toHaveLength(1);
      const itemProductId = res.body.data.items[0].productId;
      expect(typeof itemProductId === 'object' ? itemProductId._id : itemProductId).toBe(productId);
    });

    it('should filter out out-of-stock variants', async () => {
      const lowStockProduct = await ProductModel.create({
        name: { ta: 'குறഞ്ഞ சரக்கு', en: 'Low Stock' },
        description: { ta: '...', en: '...' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{
          size: '100g',
          unit: 'g',
          price: { regular: { amount: 20, currency: 'INR' } },
          sku: 'MB-SPI-LOW',
          stock: 1,
          lowStockThreshold: 5,
          isActive: true,
        }],
        images: [{ url: '/low.jpg', alt: 'Low', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: true,
        isFeatured: false,
        sortOrder: 1,
        createdBy: 'system',
        updatedBy: 'system',
      });
      const lowStockVariantId = lowStockProduct.variants[0]._id.toString();

      await CartModel.create({
        userId,
        items: [
          { productId, variantId, quantity: 1, addedAt: new Date() },
          { productId: lowStockProduct.id, variantId: lowStockVariantId, quantity: 5, addedAt: new Date() },
        ],
      });

      const res = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].quantity).toBe(1);
    });
  });

  describe('POST /api/cart', () => {
    it('should add item to empty cart', async () => {
      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ productId, variantId, quantity: 1 })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.itemCount).toBe(1);

      const cart = await CartModel.findOne({ userId });
      expect(cart?.items).toHaveLength(1);
      expect(cart?.items[0].quantity).toBe(1);
    });

    it('should increase quantity for existing item', async () => {
      await CartModel.create({
        userId,
        items: [{ productId, variantId, quantity: 1, addedAt: new Date() }],
      });

      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ productId, variantId, quantity: 2 })
        .expect(200);

      expect(res.body.data.itemCount).toBe(3);

      const cart = await CartModel.findOne({ userId });
      expect(cart?.items[0].quantity).toBe(3);
    });

    it('should reject quantity exceeding stock', async () => {
      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ productId, variantId, quantity: 150 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('OUT_OF_STOCK');
    });

    it('should reject invalid product/variant ID', async () => {
      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ productId: 'invalid', variantId: 'invalid', quantity: 1 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject inactive product', async () => {
      const inactiveProduct = await ProductModel.create({
        name: { ta: 'பழைய பொருள்', en: 'Old Product' },
        description: { ta: '...', en: '...' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{
          size: '100g',
          unit: 'g',
          price: { regular: { amount: 30, currency: 'INR' } },
          sku: 'MB-SPI-OLD',
          stock: 50,
          lowStockThreshold: 5,
          isActive: false,
        }],
        images: [{ url: '/old.jpg', alt: 'Old', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: false,
        isFeatured: false,
        sortOrder: 1,
        createdBy: 'system',
        updatedBy: 'system',
      });
      const inactiveVariantId = inactiveProduct.variants[0]._id.toString();

      const res = await request(app)
        .post('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ productId: inactiveProduct.id, variantId: inactiveVariantId, quantity: 1 })
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('PUT /api/cart/:itemId', () => {
    let cartItemId: string;

    beforeEach(async () => {
      const cart = await CartModel.create({
        userId,
        items: [{ productId, variantId, quantity: 2, addedAt: new Date() }],
      });
      cartItemId = cart.items[0]._id.toString();
    });

    it('should update quantity', async () => {
      const res = await request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 5 })
        .expect(200);

      expect(res.body.success).toBe(true);

      const cart = await CartModel.findOne({ userId });
      expect(cart?.items[0].quantity).toBe(5);
    });

    it('should remove item when quantity is 0', async () => {
      const res = await request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 0 })
        .expect(200);

      expect(res.body.success).toBe(true);

      const cart = await CartModel.findOne({ userId });
      expect(cart?.items).toHaveLength(0);
    });

    it('should reject quantity exceeding stock', async () => {
      const res = await request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 150 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('OUT_OF_STOCK');
    });

    it('should reject invalid quantity', async () => {
      const res = await request(app)
        .put(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: -1 })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject non-existent item', async () => {
      const res = await request(app)
        .put('/api/cart/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ quantity: 1 })
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ITEM_NOT_FOUND');
    });
  });

  describe('DELETE /api/cart/:itemId', () => {
    let cartItemId: string;

    beforeEach(async () => {
      const cart = await CartModel.create({
        userId,
        items: [{ productId, variantId, quantity: 2, addedAt: new Date() }],
      });
      cartItemId = cart.items[0]._id.toString();
    });

    it('should remove item from cart', async () => {
      const res = await request(app)
        .delete(`/api/cart/${cartItemId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);

      const cart = await CartModel.findOne({ userId });
      expect(cart?.items).toHaveLength(0);
    });

    it('should reject invalid item ID', async () => {
      const res = await request(app)
        .delete('/api/cart/invalid')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('DELETE /api/cart (clear cart)', () => {
    it('should clear all items', async () => {
      await CartModel.create({
        userId,
        items: [
          { productId, variantId, quantity: 2, addedAt: new Date() },
          { productId, variantId, quantity: 1, addedAt: new Date() },
        ],
      });

      const res = await request(app)
        .delete('/api/cart')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);

      const cart = await CartModel.findOne({ userId });
      expect(cart?.items).toHaveLength(0);
    });
  });
});