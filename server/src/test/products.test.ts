import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import productRoutes from '../routes/products';
import { ProductModel } from '../models';
import { generateAccessToken } from '../middleware/auth';
import { AdminUserModel } from '../models';
import { errorHandler } from '../middleware/errorHandler';

const app = express();
app.use(express.json());
app.use('/api/products', productRoutes);
app.use(errorHandler);

describe('Products', () => {
  let adminToken: string;

  beforeEach(async () => {
    await ProductModel.deleteMany({});
    await AdminUserModel.deleteMany({});

    const admin = await AdminUserModel.create({
      username: 'admin',
      email: 'admin@test.com',
      name: 'Admin User',
      role: 'super-admin',
      permissions: ['products:read', 'products:write', 'products:delete'],
      isActive: true,
      passwordHash: 'hashed',
    });

    adminToken = generateAccessToken({ id: admin.id, type: 'admin' });
  });

  describe('GET /api/products', () => {
    it('should return paginated products', async () => {
      await ProductModel.create({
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

      const res = await request(app)
        .get('/api/products')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(20);
      expect(res.body.meta.total).toBe(1);
    });

    it('should filter by category', async () => {
      await ProductModel.create([
        { name: { ta: 'தேங்காய்', en: 'Coconut' }, description: { ta: '...', en: '...' }, category: 'spices', brand: 'Maharaja Brands', variants: [{ size: '500g', unit: 'g', price: { regular: { amount: 50, currency: 'INR' } }, sku: 'MB-SPI-001', stock: 100, lowStockThreshold: 10, isActive: true }], images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }], tags: ['spices'], isActive: true, isFeatured: false, sortOrder: 0, createdBy: 'system', updatedBy: 'system' },
        { name: { ta: 'அரிசி', en: 'Rice' }, description: { ta: '...', en: '...' }, category: 'rice', brand: 'Maharaja Brands', variants: [{ size: '1kg', unit: 'kg', price: { regular: { amount: 60, currency: 'INR' } }, sku: 'MB-RIC-001', stock: 50, lowStockThreshold: 5, isActive: true }], images: [{ url: '/rice.jpg', alt: 'Rice', isPrimary: true, sortOrder: 0 }], tags: ['rice'], isActive: true, isFeatured: false, sortOrder: 1, createdBy: 'system', updatedBy: 'system' },
      ]);

      const res = await request(app)
        .get('/api/products?category=spices')
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].category).toBe('spices');
    });

    it('should search by query', async () => {
      await ProductModel.create({
        name: { ta: 'தேங்காய் எண்ணெய்', en: 'Coconut Oil' },
        description: { ta: 'தூய தேங்காய் எண்ணெய்', en: 'Pure coconut oil' },
        category: 'oil',
        brand: 'Maharaja Brands',
        variants: [{ size: '500ml', unit: 'ml', price: { regular: { amount: 120, currency: 'INR' } }, sku: 'MB-OIL-001', stock: 100, lowStockThreshold: 10, isActive: true }],
        images: [{ url: '/coconut-oil.jpg', alt: 'Coconut Oil', isPrimary: true, sortOrder: 0 }],
        tags: ['oil'],
        isActive: true,
        isFeatured: false,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const res = await request(app)
        .get('/api/products?query=தேங்காய்')
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name.ta).toContain('தேங்காய்');
    });
  });

  describe('GET /api/products/featured', () => {
    it('should return only featured products', async () => {
      await ProductModel.create([
        { name: { ta: 'தேங்காய்', en: 'Coconut' }, description: { ta: '...', en: '...' }, category: 'spices', brand: 'Maharaja Brands', variants: [{ size: '500g', unit: 'g', price: { regular: { amount: 50, currency: 'INR' } }, sku: 'MB-SPI-001', stock: 100, lowStockThreshold: 10, isActive: true }], images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }], tags: ['spices'], isActive: true, isFeatured: true, sortOrder: 0, createdBy: 'system', updatedBy: 'system' },
        { name: { ta: 'அரிசி', en: 'Rice' }, description: { ta: '...', en: '...' }, category: 'rice', brand: 'Maharaja Brands', variants: [{ size: '1kg', unit: 'kg', price: { regular: { amount: 60, currency: 'INR' } }, sku: 'MB-RIC-001', stock: 50, lowStockThreshold: 5, isActive: true }], images: [{ url: '/rice.jpg', alt: 'Rice', isPrimary: true, sortOrder: 0 }], tags: ['rice'], isActive: true, isFeatured: false, sortOrder: 1, createdBy: 'system', updatedBy: 'system' },
      ]);

      const res = await request(app)
        .get('/api/products/featured')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].isFeatured).toBe(true);
    });
  });

  describe('GET /api/products/:id', () => {
    it('should return product by ID', async () => {
      const product = await ProductModel.create({
        name: { ta: 'தேங்காய்', en: 'Coconut' },
        description: { ta: 'தூய தேங்காய்', en: 'Pure coconut' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{ size: '500g', unit: 'g', price: { regular: { amount: 50, currency: 'INR' } }, sku: 'MB-SPI-001', stock: 100, lowStockThreshold: 10, isActive: true }],
        images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: true,
        isFeatured: true,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const res = await request(app)
        .get(`/api/products/${product.id}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(product.id);
      expect(res.body.data.name.ta).toBe('தேங்காய்');
    });

    it('should return 404 for invalid ID', async () => {
      const res = await request(app)
        .get('/api/products/507f1f77bcf86cd799439011')
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('POST /api/products (admin)', () => {
    it('should create product with valid data', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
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
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.name.ta).toBe('தேங்காய்');
      expect(res.body.data.variants).toHaveLength(1);
    });

    it('should reject without admin token', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({ name: { ta: 'தேங்காய்', en: 'Coconut' } })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('should reject without products:write permission', async () => {
      const limitedAdmin = await AdminUserModel.create({
        username: 'limited',
        email: 'limited@test.com',
        name: 'Limited Admin',
        role: 'staff',
        permissions: ['products:read'],
        isActive: true,
        passwordHash: 'hashed',
      });

      const limitedToken = generateAccessToken({ id: limitedAdmin.id, type: 'admin' });

      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${limitedToken}`)
        .send({ name: { ta: 'தேங்காய்', en: 'Coconut' } })
        .expect(403);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('PUT /api/products/:id (admin)', () => {
    it('should update product', async () => {
      const product = await ProductModel.create({
        name: { ta: 'தேங்காய்', en: 'Coconut' },
        description: { ta: 'தூய தேங்காய்', en: 'Pure coconut' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{ size: '500g', unit: 'g', price: { regular: { amount: 50, currency: 'INR' } }, sku: 'MB-SPI-001', stock: 100, lowStockThreshold: 10, isActive: true }],
        images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: true,
        isFeatured: true,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const res = await request(app)
        .put(`/api/products/${product.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: { ta: 'தேங்காய் எண்ணெய்', en: 'Coconut Oil' },
          isFeatured: false,
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.name.ta).toBe('தேங்காய் எண்ணெய்');
      expect(res.body.data.isFeatured).toBe(false);
    });
  });

  describe('DELETE /api/products/:id (admin)', () => {
    it('should delete product', async () => {
      const product = await ProductModel.create({
        name: { ta: 'தேங்காய்', en: 'Coconut' },
        description: { ta: 'தூய தேங்காய்', en: 'Pure coconut' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{ size: '500g', unit: 'g', price: { regular: { amount: 50, currency: 'INR' } }, sku: 'MB-SPI-001', stock: 100, lowStockThreshold: 10, isActive: true }],
        images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: true,
        isFeatured: true,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const res = await request(app)
        .delete(`/api/products/${product.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);

      const deleted = await ProductModel.findById(product.id);
      expect(deleted).toBeNull();
    });
  });

  describe('PATCH /api/products/:id/toggle (admin)', () => {
    it('should toggle product active status', async () => {
      const product = await ProductModel.create({
        name: { ta: 'தேங்காய்', en: 'Coconut' },
        description: { ta: 'தூய தேங்காய்', en: 'Pure coconut' },
        category: 'spices',
        brand: 'Maharaja Brands',
        variants: [{ size: '500g', unit: 'g', price: { regular: { amount: 50, currency: 'INR' } }, sku: 'MB-SPI-001', stock: 100, lowStockThreshold: 10, isActive: true }],
        images: [{ url: '/coconut.jpg', alt: 'Coconut', isPrimary: true, sortOrder: 0 }],
        tags: ['spices'],
        isActive: true,
        isFeatured: true,
        sortOrder: 0,
        createdBy: 'system',
        updatedBy: 'system',
      });

      const res = await request(app)
        .patch(`/api/products/${product.id}/toggle`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.isActive).toBe(false);
    });
  });
});