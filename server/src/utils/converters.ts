import { Types } from 'mongoose';
import { Order, OrderItem, OrderTimelineEvent, Money, Address } from '@maharaja-brands/shared';

interface MongooseOrderDoc {
  _id: Types.ObjectId;
  orderNumber: string;
  userId: Types.ObjectId;
  userName: string;
  userPhone: string;
  items: Array<{
    _id: Types.ObjectId;
    productId: Types.ObjectId;
    productName: { ta: string; en: string };
    variantId: Types.ObjectId;
    variantSize: string;
    variantSku: string;
    quantity: number;
    unitPrice: Money;
    totalPrice: Money;
    image?: string;
  }>;
  subtotal: Money;
  discount: Money;
  deliveryCharge: Money;
  tax: Money;
  total: Money;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod';
  paymentStatus: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  utr?: string;
  status: Order['status'];
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: Address;
  pickupAddress?: Address;
  deliveryInstructions?: string;
  timeline: Array<{
    _id: Types.ObjectId;
    status: OrderTimelineEvent['status'];
    timestamp: Date;
    actor: OrderTimelineEvent['actor'];
    actorId?: string;
    actorName?: string;
    note?: string;
    metadata?: Record<string, unknown>;
  }>;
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

export function convertMongooseOrder(doc: MongooseOrderDoc): Order {
  return {
    id: doc._id.toHexString(),
    orderNumber: doc.orderNumber,
    userId: doc.userId.toHexString(),
    userName: doc.userName,
    userPhone: doc.userPhone,
    items: doc.items.map(item => ({
      productId: item.productId.toHexString(),
      productName: item.productName,
      variantId: item.variantId.toHexString(),
      variantSize: item.variantSize,
      variantSku: item.variantSku,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      image: item.image,
    })),
    subtotal: doc.subtotal,
    discount: doc.discount,
    deliveryCharge: doc.deliveryCharge,
    tax: doc.tax,
    total: doc.total,
    paymentMethod: doc.paymentMethod,
    paymentStatus: doc.paymentStatus,
    razorpayOrderId: doc.razorpayOrderId,
    razorpayPaymentId: doc.razorpayPaymentId,
    razorpaySignature: doc.razorpaySignature,
    utr: doc.utr,
    status: doc.status,
    deliveryType: doc.deliveryType,
    deliveryAddress: doc.deliveryAddress,
    pickupAddress: doc.pickupAddress,
    deliveryInstructions: doc.deliveryInstructions,
    timeline: doc.timeline.map(t => ({
      status: t.status,
      timestamp: t.timestamp,
      actor: t.actor,
      actorId: t.actorId,
      actorName: t.actorName,
      note: t.note,
      metadata: t.metadata,
    })),
    verification: {
      paymentVerified: doc.verification.paymentVerified,
      paymentVerifiedAt: doc.verification.paymentVerifiedAt,
      paymentVerifiedBy: doc.verification.paymentVerifiedBy,
      customerContacted: doc.verification.customerContacted,
      customerContactedAt: doc.verification.customerContactedAt,
      customerContactedBy: doc.verification.customerContactedBy,
      addressVerified: doc.verification.addressVerified,
      addressVerifiedAt: doc.verification.addressVerifiedAt,
      addressVerifiedBy: doc.verification.addressVerifiedBy,
    },
    confirmedAt: doc.confirmedAt,
    confirmedBy: doc.confirmedBy,
    dispatchedAt: doc.dispatchedAt,
    dispatchedBy: doc.dispatchedBy,
    deliveredAt: doc.deliveredAt,
    deliveredBy: doc.deliveredBy,
    cancelledAt: doc.cancelledAt,
    cancelledBy: doc.cancelledBy,
    cancellationReason: doc.cancellationReason,
    refundAmount: doc.refundAmount,
    refundAt: doc.refundAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function convertMongooseOrders(docs: MongooseOrderDoc[]): Order[] {
  return docs.map(convertMongooseOrder);
}