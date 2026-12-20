import mongoose, { Document, Schema, Types } from 'mongoose';
import { Offer, Coupon, Money, ProductCategory } from '@maharaja-brands/shared';

export interface IOffer extends Document {
  name: { ta: string; en: string };
  description: { ta: string; en: string };
  type: 'percentage' | 'fixed' | 'bogo' | 'bundle';
  value: number;
  applicableProducts: Types.ObjectId[];
  applicableCategories: ProductCategory[];
  minOrderAmount?: Money;
  maxDiscount?: Money;
  startDate: Date;
  endDate: Date;
  usageLimit?: number;
  usageCount: number;
  isActive: boolean;
  code?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICoupon extends Document {
  code: string;
  name: { ta: string; en: string };
  description: { ta: string; en: string };
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: Money;
  maxDiscount?: Money;
  applicableProducts: Types.ObjectId[];
  applicableCategories: ProductCategory[];
  usageLimit: number;
  usageCount: number;
  userLimit: number;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MoneySchema = new Schema({
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, enum: ['INR'], default: 'INR' },
}, { _id: false });

const OfferSchema = new Schema<IOffer>({
  name: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  description: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  type: { type: String, required: true, enum: ['percentage', 'fixed', 'bogo', 'bundle'] },
  value: { type: Number, required: true, min: 0 },
  applicableProducts: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  applicableCategories: [{ type: String, enum: ['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special'] }],
  minOrderAmount: { type: MoneySchema },
  maxDiscount: { type: MoneySchema },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  usageLimit: { type: Number, min: 1 },
  usageCount: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
  code: { type: String, trim: true, uppercase: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

OfferSchema.index({ code: 1 }, { unique: true, sparse: true });
OfferSchema.index({ isActive: 1, startDate: 1, endDate: 1 });
OfferSchema.index({ applicableProducts: 1 });
OfferSchema.index({ applicableCategories: 1 });

OfferSchema.virtual('id').get(function (this: IOffer) {
  return this._id.toHexString();
});

const CouponSchema = new Schema<ICoupon>({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  name: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  description: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  type: { type: String, required: true, enum: ['percentage', 'fixed'] },
  value: { type: Number, required: true, min: 0 },
  minOrderAmount: { type: MoneySchema },
  maxDiscount: { type: MoneySchema },
  applicableProducts: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  applicableCategories: [{ type: String, enum: ['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special'] }],
  usageLimit: { type: Number, required: true, min: 1 },
  usageCount: { type: Number, default: 0, min: 0 },
  userLimit: { type: Number, required: true, min: 1, default: 1 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

CouponSchema.index({ isActive: 1, startDate: 1, endDate: 1 });
CouponSchema.index({ applicableProducts: 1 });
CouponSchema.index({ applicableCategories: 1 });

CouponSchema.virtual('id').get(function (this: ICoupon) {
  return this._id.toHexString();
});

export const OfferModel = mongoose.model<IOffer>('Offer', OfferSchema);
export const CouponModel = mongoose.model<ICoupon>('Coupon', CouponSchema);