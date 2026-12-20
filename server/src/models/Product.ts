import mongoose, { Document, Schema, Types } from 'mongoose';
import { Product, ProductVariant, ProductImage, ProductCategory, Price, Money } from '@maharaja-brands/shared';

export interface IProductVariant extends Document {
  size: string;
  weight?: string;
  unit: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
  price: Price;
  sku: string;
  barcode?: string;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface IProductImage extends Document {
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface IProduct extends Document {
  name: { ta: string; en: string };
  description: { ta: string; en: string };
  category: ProductCategory;
  subCategory?: string;
  brand: string;
  variants: IProductVariant[];
  images: IProductImage[];
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const MoneySchema = new Schema<Money>({
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, enum: ['INR'], default: 'INR' },
}, { _id: false });

const PriceSchema = new Schema<Price>({
  regular: { type: MoneySchema, required: true },
  sale: { type: MoneySchema },
  offerId: { type: String },
}, { _id: false });

const ProductVariantSchema = new Schema<IProductVariant>({
  size: { type: String, required: true, trim: true },
  weight: { type: String, trim: true },
  unit: { type: String, required: true, enum: ['g', 'kg', 'pcs', 'ml', 'l'] },
  price: { type: PriceSchema, required: true },
  sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
  barcode: { type: String, trim: true },
  stock: { type: Number, required: true, min: 0, default: 0 },
  lowStockThreshold: { type: Number, required: true, min: 0, default: 10 },
  isActive: { type: Boolean, default: true },
}, { _id: true, timestamps: false });

const ProductImageSchema = new Schema<IProductImage>({
  url: { type: String, required: true, trim: true },
  alt: { type: String, required: true, trim: true },
  isPrimary: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
}, { _id: true, timestamps: false });

const ProductSchema = new Schema<IProduct>({
  name: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  description: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  category: {
    type: String,
    required: true,
    enum: ['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special'],
  },
  subCategory: { type: String, trim: true },
  brand: { type: String, required: true, trim: true, default: 'Maharaja Brands' },
  variants: { type: [ProductVariantSchema], required: true, validate: (v: IProductVariant[]) => v.length > 0 },
  images: { type: [ProductImageSchema], default: [] },
  tags: [{ type: String, trim: true }],
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 },
  createdBy: { type: String, required: true },
  updatedBy: { type: String, required: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

ProductSchema.index({ 'name.ta': 'text', 'name.en': 'text', 'description.ta': 'text', 'description.en': 'text', tags: 'text' });
ProductSchema.index({ category: 1, isActive: 1 });
ProductSchema.index({ isFeatured: 1, isActive: 1 });
ProductSchema.index({ sortOrder: 1 });

ProductSchema.virtual('id').get(function (this: IProduct) {
  return this._id.toHexString();
});

export const ProductModel = mongoose.model<IProduct>('Product', ProductSchema);