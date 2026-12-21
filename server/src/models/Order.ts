import mongoose, { Document, Schema, Types } from 'mongoose';
import { Order, OrderItem, OrderStatus, PaymentStatus, PaymentMethod, Money, Address, OrderTimelineEvent } from '@maharaja-brands/shared';

export interface IOrderPackagingLine {
  size: string;
  weightValue: number;
  unit: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
  baseWeightPerPacket: number;
  packetCount: number;
  totalBaseWeight: number;
  unitPrice?: Money;
}

export interface IOrderItem extends Document {
  productId: Types.ObjectId;
  productName: { ta: string; en: string };
  variantId: Types.ObjectId;
  variantSize: string;
  variantSku: string;
  quantity: number;
  requestedTotalValue?: number;
  requestedUnit?: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
  totalPacketCount?: number;
  stockUnit?: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
  stockQuantityToConsume?: number;
  packagingBreakdown?: IOrderPackagingLine[];
  unitPrice: Money;
  totalPrice: Money;
  image?: string;
}

export interface IOrderTimelineEvent extends Document {
  status: OrderStatus;
  timestamp: Date;
  actor: 'customer' | 'system' | 'admin';
  actorId?: string;
  actorName?: string;
  note?: string;
  metadata?: Record<string, unknown>;
}

export interface IOrder extends Document {
  orderNumber: string;
  userId: Types.ObjectId;
  userName: string;
  userPhone: string;
  items: IOrderItem[];
  subtotal: Money;
  discount: Money;
  deliveryCharge: Money;
  tax: Money;
  total: Money;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  utr?: string;
  status: OrderStatus;
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: Address;
  pickupAddress?: Address;
  deliveryInstructions?: string;
  timeline: IOrderTimelineEvent[];
  verification: {
    paymentVerified: boolean;
    paymentVerifiedAt?: Date;
    paymentVerifiedBy?: string;
    customerContacted: boolean;
    customerContactedAt?: Date;
    customerContactedBy?: string;
    addressVerified: boolean;
    addressVerifiedAt?: Date;
    addressVerifiedBy?: string;
  };
  confirmedAt?: Date;
  confirmedBy?: string;
  dispatchedAt?: Date;
  dispatchedBy?: string;
  deliveredAt?: Date;
  deliveredBy?: string;
  cancelledAt?: Date;
  cancelledBy?: string;
  cancellationReason?: string;
  refundAmount?: Money;
  refundAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MoneySchema = new Schema<Money>({
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, enum: ['INR'], default: 'INR' },
}, { _id: false });

const OrderPackagingLineSchema = new Schema<IOrderPackagingLine>({
  size: { type: String, required: true, trim: true },
  weightValue: { type: Number, required: true, min: 0.001 },
  unit: { type: String, required: true, enum: ['g', 'kg', 'pcs', 'ml', 'l'] },
  baseWeightPerPacket: { type: Number, required: true, min: 1 },
  packetCount: { type: Number, required: true, min: 1 },
  totalBaseWeight: { type: Number, required: true, min: 1 },
  unitPrice: { type: MoneySchema },
}, { _id: false });

const OrderItemSchema = new Schema<IOrderItem>({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  variantId: { type: Schema.Types.ObjectId, required: true },
  variantSize: { type: String, required: true, trim: true },
  variantSku: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  requestedTotalValue: { type: Number, min: 0.001 },
  requestedUnit: { type: String, enum: ['g', 'kg', 'pcs', 'ml', 'l'] },
  totalPacketCount: { type: Number, min: 1 },
  stockUnit: { type: String, enum: ['g', 'kg', 'pcs', 'ml', 'l'] },
  stockQuantityToConsume: { type: Number, min: 0.001 },
  packagingBreakdown: { type: [OrderPackagingLineSchema], default: undefined },
  unitPrice: { type: MoneySchema, required: true },
  totalPrice: { type: MoneySchema, required: true },
  image: { type: String },
}, { _id: true, timestamps: false });

const OrderTimelineEventSchema = new Schema<IOrderTimelineEvent>({
  status: { type: String, required: true, enum: [
    'pending', 'payment_pending', 'payment_verified', 'customer_contacted', 'address_verified',
    'confirmed', 'preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery',
    'delivered', 'completed', 'cancelled', 'refunded', 'failed',
  ]},
  timestamp: { type: Date, required: true, default: Date.now },
  actor: { type: String, required: true, enum: ['customer', 'system', 'admin'] },
  actorId: { type: String },
  actorName: { type: String },
  note: { type: String },
  metadata: { type: Schema.Types.Mixed },
}, { _id: true, timestamps: false });

const AddressSchema = new Schema<Address>({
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
}, { _id: true, timestamps: false });

const VerificationSchema = new Schema({
  paymentVerified: { type: Boolean, default: false },
  paymentVerifiedAt: { type: Date },
  paymentVerifiedBy: { type: String },
  customerContacted: { type: Boolean, default: false },
  customerContactedAt: { type: Date },
  customerContactedBy: { type: String },
  addressVerified: { type: Boolean, default: false },
  addressVerifiedAt: { type: Date },
  addressVerifiedBy: { type: String },
}, { _id: false });

const OrderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true, trim: true },
  userPhone: { type: String, required: true, trim: true },
  items: { type: [OrderItemSchema], required: true, validate: (v: IOrderItem[]) => v.length > 0 },
  subtotal: { type: MoneySchema, required: true },
  discount: { type: MoneySchema, required: true, default: { amount: 0, currency: 'INR' } },
  deliveryCharge: { type: MoneySchema, required: true, default: { amount: 0, currency: 'INR' } },
  tax: { type: MoneySchema, required: true, default: { amount: 0, currency: 'INR' } },
  total: { type: MoneySchema, required: true },
  paymentMethod: { type: String, required: true, enum: ['upi', 'card', 'netbanking', 'wallet', 'cod'] },
  paymentStatus: { type: String, required: true, enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled'], default: 'pending' },
  razorpayOrderId: { type: String, trim: true },
  razorpayPaymentId: { type: String, trim: true },
  razorpaySignature: { type: String, trim: true },
  utr: { type: String, trim: true },
  status: { type: String, required: true, enum: [
    'pending', 'payment_pending', 'payment_verified', 'customer_contacted', 'address_verified',
    'confirmed', 'preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery',
    'delivered', 'completed', 'cancelled', 'refunded', 'failed',
  ], default: 'pending' },
  deliveryType: { type: String, required: true, enum: ['delivery', 'pickup'] },
  deliveryAddress: { type: AddressSchema },
  pickupAddress: { type: AddressSchema },
  deliveryInstructions: { type: String, trim: true },
  timeline: { type: [OrderTimelineEventSchema], default: [] },
  verification: { type: VerificationSchema, default: {} },
  confirmedAt: { type: Date },
  confirmedBy: { type: String },
  dispatchedAt: { type: Date },
  dispatchedBy: { type: String },
  deliveredAt: { type: Date },
  deliveredBy: { type: String },
  cancelledAt: { type: Date },
  cancelledBy: { type: String },
  cancellationReason: { type: String },
  refundAmount: { type: MoneySchema },
  refundAt: { type: Date },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

OrderSchema.index({ userId: 1, createdAt: -1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ paymentStatus: 1 });
OrderSchema.index({ 'verification.paymentVerified': 1, 'verification.customerContacted': 1, 'verification.addressVerified': 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ razorpayOrderId: 1 });
OrderSchema.index({ razorpayPaymentId: 1 });

OrderSchema.virtual('id').get(function (this: IOrder) {
  return this._id.toHexString();
});

export const OrderModel = mongoose.model<IOrder>('Order', OrderSchema);