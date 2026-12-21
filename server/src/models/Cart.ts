import mongoose, { Document, Schema, Types, HydratedDocument } from 'mongoose';
import { CartItem as SharedCartItem } from '@maharaja-brands/shared';

export interface CartItemData {
  _id: Types.ObjectId;
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  quantity: number;
  packaging?: {
    requestedTotalValue: number;
    requestedUnit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
    totalPacketCount: number;
    stockUnit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
    stockQuantityToConsume: number;
    breakdown: Array<{ size: string; packetCount: number }>;
  };
  addedAt: Date;
}

export interface ICart extends Document {
  userId: Types.ObjectId;
  items: CartItemData[];
  createdAt: Date;
  updatedAt: Date;
}

export type CartItemDocument = HydratedDocument<CartItemData>;

const CartItemSchema = new Schema<CartItemData>({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: Schema.Types.ObjectId, required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  packaging: {
    requestedTotalValue: { type: Number },
    requestedUnit: { type: String, enum: ['g', 'kg', 'ml', 'l', 'pcs'] },
    totalPacketCount: { type: Number },
    stockUnit: { type: String, enum: ['g', 'kg', 'ml', 'l', 'pcs'] },
    stockQuantityToConsume: { type: Number },
    breakdown: {
      type: [{
        _id: false,
        size: { type: String, required: true },
        packetCount: { type: Number, required: true, min: 1 },
      }],
      default: undefined,
    },
  },
  addedAt: { type: Date, default: Date.now },
}, { _id: true, timestamps: false });

const CartSchema = new Schema<ICart>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: { type: [CartItemSchema], default: [] },
}, {
  timestamps: { updatedAt: 'updatedAt', createdAt: 'createdAt' },
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});



CartSchema.virtual('id').get(function (this: ICart) {
  return this._id.toHexString();
});

export const CartModel = mongoose.model<ICart>('Cart', CartSchema);