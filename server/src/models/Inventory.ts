import mongoose, { Document, Schema, Types } from 'mongoose';
import { InventoryMovement, StockLevel } from '@maharaja-brands/shared';

export interface IInventoryMovement extends Document {
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  type: 'in' | 'out' | 'adjustment' | 'return' | 'waste';
  quantity: number;
  reason: string;
  referenceType?: 'order' | 'purchase' | 'adjustment' | 'return';
  referenceId?: Types.ObjectId;
  performedBy: string;
  performedAt: Date;
  batchNumber?: string;
  expiryDate?: Date;
}

export interface IStockLevel extends Document {
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  available: number;
  reserved: number;
  total: number;
  lastUpdated: Date;
}

const InventoryMovementSchema = new Schema<IInventoryMovement>({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, required: true, enum: ['in', 'out', 'adjustment', 'return', 'waste'] },
  quantity: { type: Number, required: true },
  reason: { type: String, required: true, trim: true },
  referenceType: { type: String, enum: ['order', 'purchase', 'adjustment', 'return'] },
  referenceId: { type: Schema.Types.ObjectId },
  performedBy: { type: String, required: true },
  performedAt: { type: Date, default: Date.now },
  batchNumber: { type: String, trim: true },
  expiryDate: { type: Date },
}, { _id: true, timestamps: false });

InventoryMovementSchema.index({ productId: 1, variantId: 1, performedAt: -1 });
InventoryMovementSchema.index({ referenceType: 1, referenceId: 1 });
InventoryMovementSchema.index({ performedBy: 1, performedAt: -1 });

const StockLevelSchema = new Schema<IStockLevel>({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: Schema.Types.ObjectId, required: true },
  available: { type: Number, required: true, min: 0, default: 0 },
  reserved: { type: Number, required: true, min: 0, default: 0 },
  total: { type: Number, required: true, min: 0, default: 0 },
  lastUpdated: { type: Date, default: Date.now },
}, { _id: true, timestamps: false });

StockLevelSchema.index({ productId: 1, variantId: 1 }, { unique: true });
StockLevelSchema.index({ available: 1 });

export const InventoryMovementModel = mongoose.model<IInventoryMovement>('InventoryMovement', InventoryMovementSchema);
export const StockLevelModel = mongoose.model<IStockLevel>('StockLevel', StockLevelSchema);