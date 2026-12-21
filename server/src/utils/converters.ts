import { Types } from 'mongoose';
import { Order, OrderItem, OrderTimelineEvent, Money, Address } from '@maharaja-brands/shared';

interface MongooseOrderDoc {
  _id: Types.ObjectId;
  orderNumber: string;
  source?: 'WEBSITE' | 'WHATSAPP' | 'PHONE_CALL' | 'WALK_IN';
  createdBy?: { id: string; role: 'customer' | 'admin' | 'system'; name: string };
  updatedBy?: { id: string; role: 'customer' | 'admin' | 'system'; name: string };
  notes?: Array<{ _id?: Types.ObjectId; authorId: string; authorName: string; text: string; createdAt: Date }>;
  paymentRecords?: Array<{ _id?: Types.ObjectId; method: string; amount: Money; reference?: string; recordedBy: string; recordedByName: string; recordedAt: Date; note?: string }>;
  modificationRequests?: Array<{ _id?: Types.ObjectId; requestedBy: string; requestedByName: string; requestedAt: Date; message: string; status: 'pending' | 'approved' | 'rejected'; previousSubtotal: Money; previousTotal: Money; resolvedBy?: string; resolvedAt?: Date; resolutionNote?: string }>;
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
    requestedTotalValue?: number;
    requestedUnit?: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
    totalPacketCount?: number;
    stockUnit?: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
    stockQuantityToConsume?: number;
    packagingBreakdown?: Array<{
      size: string;
      weightValue: number;
      unit: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
      baseWeightPerPacket: number;
      packetCount: number;
      totalBaseWeight: number;
      unitPrice?: Money;
    }>;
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
    ...(doc.source !== undefined && { source: doc.source }),
    ...(doc.createdBy !== undefined && { createdBy: doc.createdBy }),
    ...(doc.updatedBy !== undefined && { updatedBy: doc.updatedBy }),
    ...(doc.notes !== undefined && { notes: doc.notes }),
    ...(doc.paymentRecords !== undefined && { paymentRecords: doc.paymentRecords }),
    ...(doc.modificationRequests !== undefined && { modificationRequests: doc.modificationRequests }),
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
      ...(item.requestedTotalValue !== undefined && { requestedTotalValue: item.requestedTotalValue }),
      ...(item.requestedUnit !== undefined && { requestedUnit: item.requestedUnit }),
      ...(item.totalPacketCount !== undefined && { totalPacketCount: item.totalPacketCount }),
      ...(item.stockUnit !== undefined && { stockUnit: item.stockUnit }),
      ...(item.stockQuantityToConsume !== undefined && { stockQuantityToConsume: item.stockQuantityToConsume }),
      ...(item.packagingBreakdown !== undefined && { packagingBreakdown: item.packagingBreakdown }),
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