import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/database';
import { env } from '../config/env';
import {
  ProductModel,
  UserModel,
  AdminUserModel,
  ShopSettingsModel,
  StockLevelModel,
} from '../models';
import { DEFAULT_PRODUCTS, DEFAULT_SHOP_SETTINGS, PRODUCT_CATEGORIES, ROLE_PERMISSIONS } from '@maharaja-brands/shared';
import { initializeStockLevel } from '../services/inventory';

async function seedDatabase(): Promise<void> {
  console.log('Starting database seed...');

  await connectDB();

  // Clear existing data (only in development)
  if (env.nodeEnv === 'development') {
    console.log('Clearing existing data...');
    await Promise.all([
      ProductModel.deleteMany({}),
      UserModel.deleteMany({}),
      AdminUserModel.deleteMany({}),
      ShopSettingsModel.deleteMany({}),
      StockLevelModel.deleteMany({}),
    ]);
  }

  // Create admin user
  console.log('Creating admin user...');
  const adminPassword = await bcrypt.hash('admin123', 12);
  await AdminUserModel.create({
    username: 'admin',
    email: 'admin@maharajabrands.com',
    passwordHash: adminPassword,
    name: 'Admin User',
    role: 'super-admin',
    permissions: ROLE_PERMISSIONS['super-admin'],
    isActive: true,
  });

  // Create manager user
  const managerPassword = await bcrypt.hash('manager123', 12);
  await AdminUserModel.create({
    username: 'manager',
    email: 'manager@maharajabrands.com',
    passwordHash: managerPassword,
    name: 'Manager User',
    role: 'manager',
    permissions: ROLE_PERMISSIONS.manager,
    isActive: true,
  });

  console.log('Admin users created');

  // Create shop settings
  console.log('Creating shop settings...');
  const settings = await ShopSettingsModel.create({
    ...DEFAULT_SHOP_SETTINGS,
    razorpay: {
      keyId: env.razorpay.keyId,
      keySecret: env.razorpay.keySecret,
      webhookSecret: env.razorpay.webhookSecret,
      testMode: env.razorpay.testMode,
    },
    cloudinary: {
      cloudName: env.cloudinary.cloudName,
      apiKey: env.cloudinary.apiKey,
      apiSecret: env.cloudinary.apiSecret,
    },
    gemini: {
      apiKey: env.gemini.apiKey,
    },
  });
  console.log('Shop settings created');

  // Create products
  console.log('Creating products...');
  for (let productIndex = 0; productIndex < DEFAULT_PRODUCTS.length; productIndex++) {
    const productData = DEFAULT_PRODUCTS[productIndex];
    const variants = productData.variants.map(v => ({
      size: v.size,
      unit: v.unit,
      price: {
        regular: { amount: v.price, currency: 'INR' as const },
      },
      sku: `MB-${productData.category.toUpperCase().slice(0, 3)}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      stock: productData.stock,
      lowStockThreshold: 10,
      isActive: true,
    }));

    const product = await ProductModel.create({
      name: { ta: productData.tamilName, en: productData.englishName },
      description: { ta: productData.description, en: productData.description },
      category: productData.category,
      brand: 'Maharaja Brands',
      variants,
      images: [{ url: `/${productData.image}`, alt: productData.tamilName, isPrimary: true, sortOrder: 0 }],
      tags: [productData.category],
      isActive: true,
      isFeatured: productIndex < 3,
      sortOrder: productIndex,
      createdBy: 'system',
      updatedBy: 'system',
    });

    // Initialize stock levels
    for (const variant of product.variants) {
      await initializeStockLevel(product.id, variant.id.toString(), variant.stock);
    }

    console.log(`Created product: ${productData.tamilName}`);
  }

  console.log('Database seed completed successfully!');
  console.log('');
  console.log('Login credentials:');
  console.log('Admin: admin / admin123');
  console.log('Manager: manager / manager123');
  process.exit(0);
}

seedDatabase().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});