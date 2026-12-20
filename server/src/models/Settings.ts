import mongoose, { Document, Schema, Types } from 'mongoose';
import { ShopSettings, DeliverySettings, PickupSettings } from '@maharaja-brands/shared';

export interface IShopSettings extends Document {
  name: { ta: string; en: string };
  tagline: { ta: string; en: string };
  owner: string;
  phone: string;
  email: string;
  address: Address;
  gstin?: string;
  pan?: string;
  logo?: string;
  favicon?: string;
  primaryColor: string;
  secondaryColor: string;
  currency: 'INR';
  language: 'ta' | 'en';
  timezone: string;
  delivery: DeliverySettings;
  pickup: PickupSettings;
  razorpay: {
    keyId: string;
    keySecret: string;
    webhookSecret: string;
    testMode: boolean;
  };
  cloudinary: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
  };
  gemini: {
    apiKey: string;
  };
  maintenanceMode: boolean;
  maintenanceMessage: { ta: string; en: string };
  createdAt: Date;
  updatedAt: Date;
}

interface Address {
  type: 'home' | 'work' | 'other';
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  coordinates?: { lat: number; lng: number };
  isDefault: boolean;
  createdAt?: Date;
}

const MoneySchema = new Schema({
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, enum: ['INR'], default: 'INR' },
}, { _id: false });

const AddressSchema = new Schema<Address>({
  type: { type: String, enum: ['home', 'work', 'other'], default: 'work' },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  line1: { type: String, required: true, trim: true },
  line2: { type: String, trim: true },
  landmark: { type: String, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, trim: true, match: /^\d{6}$/ },
  coordinates: {
    lat: { type: Number },
    lng: { type: Number },
  },
  isDefault: { type: Boolean, default: true },
  createdAt: { type: Date },
}, { _id: false });

const DeliverySettingsSchema = new Schema<DeliverySettings>({
  enabled: { type: Boolean, default: true },
  charge: { type: MoneySchema, required: true },
  minimumOrder: { type: MoneySchema, required: true },
  freeDeliveryAbove: { type: MoneySchema },
  serviceablePincodes: [{ type: String, trim: true, match: /^\d{6}$/ }],
  estimatedDays: { type: Number, required: true, min: 0, default: 1 },
  cutoffTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/, default: '18:00' },
}, { _id: false });

const PickupSettingsSchema = new Schema<PickupSettings>({
  enabled: { type: Boolean, default: true },
  address: { type: AddressSchema, required: true },
  instructions: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  hours: {
    open: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/, default: '08:00' },
    close: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/, default: '21:00' },
  },
  days: [{ type: Number, min: 0, max: 6, default: [0, 1, 2, 3, 4, 5, 6] }],
}, { _id: false });

const RazorpaySettingsSchema = new Schema({
  keyId: { type: String, trim: true },
  keySecret: { type: String, trim: true, select: false },
  webhookSecret: { type: String, trim: true, select: false },
  testMode: { type: Boolean, default: true },
}, { _id: false });

const CloudinarySettingsSchema = new Schema({
  cloudName: { type: String, trim: true },
  apiKey: { type: String, trim: true },
  apiSecret: { type: String, trim: true, select: false },
}, { _id: false });

const GeminiSettingsSchema = new Schema({
  apiKey: { type: String, trim: true, select: false },
}, { _id: false });

const ShopSettingsSchema = new Schema<IShopSettings>({
  name: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  tagline: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  owner: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true, match: /^[6-9]\d{9}$/ },
  email: { type: String, required: true, trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  address: { type: AddressSchema, required: true },
  gstin: { type: String, trim: true, uppercase: true },
  pan: { type: String, trim: true, uppercase: true },
  logo: { type: String, trim: true },
  favicon: { type: String, trim: true },
  primaryColor: { type: String, required: true, match: /^#[0-9A-Fa-f]{6}$/, default: '#7a122e' },
  secondaryColor: { type: String, required: true, match: /^#[0-9A-Fa-f]{6}$/, default: '#054e45' },
  currency: { type: String, enum: ['INR'], default: 'INR' },
  language: { type: String, enum: ['ta', 'en'], default: 'ta' },
  timezone: { type: String, required: true, default: 'Asia/Kolkata' },
  delivery: { type: DeliverySettingsSchema, required: true },
  pickup: { type: PickupSettingsSchema, required: true },
  razorpay: { type: RazorpaySettingsSchema, required: true },
  cloudinary: { type: CloudinarySettingsSchema, required: true },
  gemini: { type: GeminiSettingsSchema, required: true },
  maintenanceMode: { type: Boolean, default: false },
  maintenanceMessage: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

ShopSettingsSchema.virtual('id').get(function (this: IShopSettings) {
  return this._id.toHexString();
});

export const ShopSettingsModel = mongoose.model<IShopSettings>('ShopSettings', ShopSettingsSchema);