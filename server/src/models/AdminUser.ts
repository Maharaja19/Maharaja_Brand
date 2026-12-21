import mongoose, { Document, Schema, Types } from 'mongoose';
import { AdminUser, Permission } from '@maharaja-brands/shared';

export interface IAdminUser extends Document {
  username: string;
  email: string;
  name: string;
  role: 'super-admin' | 'admin' | 'manager' | 'staff';
  permissions: Permission[];
  isActive: boolean;
  tokenVersion: number;
  passwordHash: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AdminUserSchema = new Schema<IAdminUser>({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['super-admin', 'admin', 'manager', 'staff'], default: 'staff' },
  permissions: [{ type: String, enum: [
    'products:read', 'products:write', 'products:delete',
    'orders:read', 'orders:write', 'orders:verify-payment', 'orders:contact-customer', 'orders:verify-address', 'orders:confirm', 'orders:dispatch', 'orders:deliver', 'orders:cancel',
    'inventory:read', 'inventory:write',
    'users:read', 'users:write',
    'settings:read', 'settings:write',
    'reports:read', 'analytics:read',
  ] }],
  isActive: { type: Boolean, default: true },
  tokenVersion: { type: Number, default: 0 },
  passwordHash: { type: String, required: true, select: false },
  lastLoginAt: { type: Date },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

AdminUserSchema.index({ role: 1 });
AdminUserSchema.index({ isActive: 1 });

AdminUserSchema.virtual('id').get(function (this: IAdminUser) {
  return this._id.toHexString();
});

export const AdminUserModel = mongoose.model<IAdminUser>('AdminUser', AdminUserSchema);