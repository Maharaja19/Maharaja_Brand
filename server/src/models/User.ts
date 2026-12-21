import mongoose, { Document, Schema, Types } from 'mongoose';
import { User, Address, Language } from '@maharaja-brands/shared';

export interface IAddress extends Document {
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
  createdAt: Date;
}

export interface IUser extends Document {
  phone: string;
  name?: string;
  email?: string;
  language: Language;
  addresses: IAddress[];
  isActive: boolean;
  isVerified: boolean;
  createdByShop: boolean;
  createdByAdminId?: string;
  tokenVersion: number;
  passwordHash?: string;
  otp?: string;
  otpHash?: string;
  otpExpiresAt?: Date;
  otpAttempts?: number;
  otpLastSentAt?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AddressSchema = new Schema<IAddress>({
  type: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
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
  isDefault: { type: Boolean, default: false },
}, { _id: true, timestamps: { createdAt: 'createdAt', updatedAt: false } });

const UserSchema = new Schema<IUser>({
  phone: { type: String, required: true, unique: true, trim: true, match: /^[6-9]\d{9}$/ },
  name: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  language: { type: String, enum: ['ta', 'en'], default: 'ta' },
  addresses: { type: [AddressSchema], default: [] },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  createdByShop: { type: Boolean, default: false },
  createdByAdminId: { type: String },
  tokenVersion: { type: Number, default: 0 },
  passwordHash: { type: String, select: false },
  otp: { type: String, select: false },
  otpHash: { type: String, select: false },
  otpExpiresAt: { type: Date, select: false },
  otpAttempts: { type: Number, default: 0, select: false },
  otpLastSentAt: { type: Date, select: false },
  lastLoginAt: { type: Date },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

UserSchema.index({ isActive: 1 });

UserSchema.virtual('id').get(function (this: IUser) {
  return this._id.toHexString();
});

export const UserModel = mongoose.model<IUser>('User', UserSchema);