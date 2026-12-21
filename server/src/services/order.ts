import { Types } from 'mongoose';
import { OrderModel } from '../models';
import { Order, OrderStatus, PaymentStatus, Money, OrderTimelineEvent } from '@maharaja-brands/shared';
import { generateOrderNumber } from '@maharaja-brands/shared';
import { reserveStock, releaseStock, confirmStockDeduction } from './inventory';
import { convertMongooseOrder, convertMongooseOrders } from '../utils/converters';
import { AppError } from '../middleware/errorHandler';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['payment_pending', 'payment_verified', 'customer_contacted', 'address_verified', 'confirmed', 'preparing', 'cancelled', 'failed'],
  payment_pending: ['payment_verified', 'failed', 'cancelled'],
  payment_verified: ['customer_contacted', 'address_verified', 'confirmed', 'preparing', 'cancelled', 'refunded'],
  customer_contacted: ['address_verified', 'confirmed', 'preparing', 'cancelled'],
  address_verified: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'ready_for_dispatch', 'cancelled', 'refunded'],
  preparing: ['ready_for_dispatch', 'dispatched', 'cancelled'],
  ready_for_dispatch: ['dispatched', 'out_for_delivery', 'delivered', 'cancelled'],
  dispatched: ['out_for_delivery', 'delivered', 'completed', 'cancelled'],
  out_for_delivery: ['delivered', 'completed', 'cancelled'],
  delivered: ['completed', 'refunded'],
  completed: ['refunded'],
  cancelled: [],
  refunded: [],
  failed: ['pending', 'payment_pending', 'cancelled'],
};

export interface CreateOrderServiceParams {
  source?: 'WEBSITE' | 'WHATSAPP' | 'PHONE_CALL' | 'WALK_IN';
  createdBy?: { id: string; role: 'customer' | 'admin' | 'system'; name: string };
  initialNote?: string;
  userId: string;
  userName: string;
  userPhone: string;
  items: {
    productId: string;
    productName: { ta: string; en: string };
    variantId: string;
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
  }[];
  subtotal: Money;
  discount: Money;
  deliveryCharge: Money;
  tax: Money;
  total: Money;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod';
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: {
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
  };
  pickupAddress?: {
    type: 'home' | 'work' | 'other';
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
  };
  deliveryInstructions?: string;
  razorpayOrderId?: string;
}

export async function createOrder(params: CreateOrderServiceParams): Promise<Order> {
  const orderId = new Types.ObjectId();
  const orderNumber = generateOrderNumber();

  const initialTimeline: OrderTimelineEvent[] = [
    {
      status: 'pending',
      timestamp: new Date(),
      actor: 'customer',
      actorId: params.userId,
      actorName: params.userName,
      note: 'Order placed',
    },
  ];

  if (params.paymentMethod !== 'cod') {
    initialTimeline.push({
      status: 'payment_pending',
      timestamp: new Date(),
      actor: 'system',
      note: 'Payment initiated',
    });
  }

  const session = await OrderModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    let createdOrder: Parameters<typeof convertMongooseOrder>[0] | null = null;
    await session.withTransaction(async () => {
      // Reserve stock for all items using authoritative weight/stock quantity (never packet count)
      for (const item of params.items) {
        const qtyToReserve = item.stockQuantityToConsume ?? item.quantity;
        await reserveStock({
          productId: item.productId,
          variantId: item.variantId,
          quantity: qtyToReserve,
          orderId: orderId.toHexString(),
          performedBy: 'system',
        }, session);
      }

      const [order] = await OrderModel.create([{
        _id: orderId,
        orderNumber,
        source: params.source || 'WEBSITE',
        createdBy: params.createdBy || { id: params.userId, role: 'customer', name: params.userName },
        updatedBy: params.createdBy || { id: params.userId, role: 'customer', name: params.userName },
        userId: new Types.ObjectId(params.userId),
        userName: params.userName,
        userPhone: params.userPhone,
        items: params.items,
        subtotal: params.subtotal,
        discount: params.discount,
        deliveryCharge: params.deliveryCharge,
        tax: params.tax,
        total: params.total,
        paymentMethod: params.paymentMethod,
        paymentStatus: params.paymentMethod === 'cod' ? 'pending' : 'processing',
        razorpayOrderId: params.razorpayOrderId,
        status: params.paymentMethod === 'cod' ? 'pending' : 'payment_pending',
        deliveryType: params.deliveryType,
        deliveryAddress: params.deliveryAddress,
        pickupAddress: params.pickupAddress,
        deliveryInstructions: params.deliveryInstructions,
        notes: params.initialNote
          ? [{
              authorId: params.createdBy?.id || params.userId,
              authorName: params.createdBy?.name || params.userName,
              text: params.initialNote,
              createdAt: new Date(),
            }]
          : [],
        paymentRecords: [],
        timeline: initialTimeline,
        verification: {
          paymentVerified: false,
          customerContacted: false,
          addressVerified: false,
        },
      }], { session });

      createdOrder = order.toObject() as unknown as Parameters<typeof convertMongooseOrder>[0];
    });

    if (!createdOrder) {
      throw new Error('Failed to create order');
    }
    return convertMongooseOrder(createdOrder);
  } finally {
    await session.endSession();
  }
}

export async function updateOrderPayment(
  orderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  utr?: string
): Promise<Order | null> {
  const order = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: {
        razorpayPaymentId,
        razorpaySignature,
        utr,
        paymentStatus: 'completed',
      },
      $push: {
        timeline: {
          status: 'payment_verified',
          timestamp: new Date(),
          actor: 'system',
          note: 'Payment completed via Razorpay',
        },
      },
    },
    { new: true }
  ).lean();

  return order ? convertMongooseOrder(order) : null;
}

export async function verifyPayment(orderId: string, adminId: string, adminName: string): Promise<Order | null> {
  const session = await OrderModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    let result: Parameters<typeof convertMongooseOrder>[0] | null = null;

    await session.withTransaction(async () => {
      const existingOrder = await OrderModel.findById(orderId).session(session).lean();
      if (!existingOrder) {
        return;
      }

      if (existingOrder.verification?.paymentVerified) {
        result = existingOrder as unknown as Parameters<typeof convertMongooseOrder>[0];
        return;
      }

      if (['cancelled', 'refunded'].includes(existingOrder.status)) {
        throw new AppError(400, 'INVALID_STATUS', `Cannot verify payment for order in status ${existingOrder.status}`);
      }

      // Atomically deduct stock for EVERY item in the order (using authoritative weight/stock quantity)
      for (const item of existingOrder.items) {
        const qtyToDeduct = (item as { stockQuantityToConsume?: number }).stockQuantityToConsume ?? item.quantity;
        await confirmStockDeduction(
          item.productId.toString(),
          item.variantId.toString(),
          qtyToDeduct,
          existingOrder._id.toString(),
          adminId,
          session
        );
      }

      const updated = await OrderModel.findByIdAndUpdate(
        orderId,
        {
          $set: {
            'verification.paymentVerified': true,
            'verification.paymentVerifiedAt': new Date(),
            'verification.paymentVerifiedBy': adminId,
            status: 'payment_verified',
          },
          $push: {
            timeline: {
              status: 'payment_verified',
              timestamp: new Date(),
              actor: 'admin',
              actorId: adminId,
              actorName: adminName,
              note: 'Payment verified by admin',
            },
          },
        },
        { new: true, session }
      ).lean();

      result = updated as unknown as Parameters<typeof convertMongooseOrder>[0] | null;
    });

    return result ? convertMongooseOrder(result) : null;
  } finally {
    await session.endSession();
  }
}

export async function contactCustomer(orderId: string, adminId: string, adminName: string): Promise<Order | null> {
  const order = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: {
        'verification.customerContacted': true,
        'verification.customerContactedAt': new Date(),
        'verification.customerContactedBy': adminId,
      },
      $push: {
        timeline: {
          status: 'customer_contacted',
          timestamp: new Date(),
          actor: 'admin',
          actorId: adminId,
          actorName: adminName,
          note: 'Customer contacted via phone',
        },
      },
    },
    { new: true }
  ).lean();

  return order ? convertMongooseOrder(order) : null;
}

export async function verifyAddress(orderId: string, adminId: string, adminName: string): Promise<Order | null> {
  const order = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: {
        'verification.addressVerified': true,
        'verification.addressVerifiedAt': new Date(),
        'verification.addressVerifiedBy': adminId,
      },
      $push: {
        timeline: {
          status: 'address_verified',
          timestamp: new Date(),
          actor: 'admin',
          actorId: adminId,
          actorName: adminName,
          note: 'Delivery address verified',
        },
      },
    },
    { new: true }
  ).lean();

  return order ? convertMongooseOrder(order) : null;
}

export async function confirmOrder(orderId: string, adminId: string, adminName: string): Promise<Order | null> {
  const order = await OrderModel.findById(orderId).lean() as Order | null;
  if (!order) return null;

  const isPickup = order.deliveryType === 'pickup';
  const allVerified = order.verification.paymentVerified &&
                      order.verification.customerContacted &&
                      (isPickup || order.verification.addressVerified);

  if (!allVerified) {
    throw new AppError(400, 'VERIFICATION_INCOMPLETE', 'All verifications must be completed before confirming order');
  }

  const updatedOrder = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: {
        status: 'confirmed',
        confirmedAt: new Date(),
        confirmedBy: adminId,
      },
      $push: {
        timeline: {
          status: 'confirmed',
          timestamp: new Date(),
          actor: 'admin',
          actorId: adminId,
          actorName: adminName,
          note: 'Order confirmed by admin',
        },
      },
    },
    { new: true }
  ).lean();

  return updatedOrder ? convertMongooseOrder(updatedOrder as unknown as Parameters<typeof convertMongooseOrder>[0]) : null;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  actorId: string,
  actorName: string,
  actor: 'admin' | 'system' = 'admin',
  note?: string
): Promise<Order | null> {
  const existing = await OrderModel.findById(orderId).lean();
  if (!existing) return null;

  const currentStatus = existing.status as OrderStatus;
  if (currentStatus !== status) {
    const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(status)) {
      throw new AppError(400, 'INVALID_TRANSITION', `Cannot transition order from ${currentStatus} to ${status}`);
    }
  }

  if (status === 'cancelled') {
    return cancelOrder(orderId, actorId, actorName, note || 'Cancelled via status update', actor === 'system' ? 'admin' : actor);
  }

  const now = new Date();
  const setFields: Record<string, unknown> = { status };
  if (status === 'dispatched') {
    setFields.dispatchedAt = now;
    setFields.dispatchedBy = actorId;
  } else if (status === 'delivered') {
    setFields.deliveredAt = now;
    setFields.deliveredBy = actorId;
  } else if (status === 'completed') {
    setFields.deliveredAt = existing.deliveredAt || now;
  }

  const order = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: setFields,
      $push: {
        timeline: {
          status,
          timestamp: now,
          actor,
          actorId,
          actorName,
          note: note || `Status updated to ${status}`,
        },
      },
    },
    { new: true }
  ).lean();

  return order ? convertMongooseOrder(order) : null;
}

export async function cancelOrder(
  orderId: string,
  actorId: string,
  actorName: string,
  reason: string,
  actor: 'admin' | 'customer' = 'admin'
): Promise<Order | null> {
  const session = await OrderModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    let result: Parameters<typeof convertMongooseOrder>[0] | null = null;

    await session.withTransaction(async () => {
      const existing = await OrderModel.findById(orderId).session(session).lean();
      if (!existing) {
        return;
      }

      // Idempotent: already cancelled, do not release stock or push timeline again
      if (existing.status === 'cancelled') {
        result = existing as unknown as Parameters<typeof convertMongooseOrder>[0];
        return;
      }

      if (['completed', 'delivered', 'refunded'].includes(existing.status)) {
        throw new AppError(400, 'INVALID_STATUS', `Cannot cancel order in status ${existing.status}`);
      }

      const now = new Date();
      const updatedOrder = await OrderModel.findOneAndUpdate(
        {
          _id: orderId,
          status: { $nin: ['cancelled', 'completed', 'delivered', 'refunded'] },
        },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: now,
            cancelledBy: actorId,
            cancellationReason: reason,
          },
          $push: {
            timeline: {
              status: 'cancelled',
              timestamp: now,
              actor,
              actorId,
              actorName,
              note: `Order cancelled: ${reason}`,
            },
          },
        },
        { new: true, session }
      ).lean();

      if (!updatedOrder) {
        const latest = await OrderModel.findById(orderId).session(session).lean();
        result = latest as unknown as Parameters<typeof convertMongooseOrder>[0] | null;
        return;
      }

      // Release reserved stock only if stock has not already been confirmed/deducted
      if (!existing.verification?.paymentVerified) {
        for (const item of existing.items) {
          const qtyToRelease = (item as { stockQuantityToConsume?: number }).stockQuantityToConsume ?? item.quantity;
          await releaseStock({
            productId: item.productId.toString(),
            variantId: item.variantId.toString(),
            quantity: qtyToRelease,
            orderId: existing._id.toString(),
            performedBy: actorId,
          }, session);
        }
      }

      result = updatedOrder as unknown as Parameters<typeof convertMongooseOrder>[0];
    });

    return result ? convertMongooseOrder(result) : null;
  } finally {
    await session.endSession();
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const order = await OrderModel.findById(orderId).lean();
  return order ? convertMongooseOrder(order) : null;
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | null> {
  const order = await OrderModel.findOne({ orderNumber }).lean();
  return order ? convertMongooseOrder(order) : null;
}

export async function getOrdersByUser(userId: string, page: number = 1, limit: number = 20): Promise<Order[]> {
  const skip = (page - 1) * limit;
  const orders = await OrderModel.find({ userId: new Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  return convertMongooseOrders(orders);
}

export async function getOrders(filters: {
  status?: OrderStatus[];
  paymentStatus?: PaymentStatus[];
  source?: string[];
  deliveryType?: 'delivery' | 'pickup';
  search?: string;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sortBy?: 'createdAt' | 'total' | 'orderNumber';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; total: number }> {
  const query: Record<string, unknown> = {};

  if (filters.status?.length) query.status = { $in: filters.status };
  if (filters.paymentStatus?.length) query.paymentStatus = { $in: filters.paymentStatus };
  if (filters.source?.length) query.source = { $in: filters.source };
  if (filters.deliveryType) query.deliveryType = filters.deliveryType;
  if (filters.userId) query.userId = new Types.ObjectId(filters.userId);
  if (filters.search) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (escaped) {
      query.$or = [
        { orderNumber: { $regex: escaped, $options: 'i' } },
        { userName: { $regex: escaped, $options: 'i' } },
        { userPhone: { $regex: escaped, $options: 'i' } },
      ];
    }
  }
  if (filters.dateFrom || filters.dateTo) {
    query.createdAt = {};
    if (filters.dateFrom) (query.createdAt as Record<string, Date>).$gte = filters.dateFrom;
    if (filters.dateTo) (query.createdAt as Record<string, Date>).$lte = filters.dateTo;
  }

  const sortDir: 1 | -1 = filters.sortOrder === 'asc' ? 1 : -1;
  const sortField = filters.sortBy === 'total' ? 'total.amount' : (filters.sortBy || 'createdAt');

  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    OrderModel.find(query).sort({ [sortField]: sortDir }).skip(skip).limit(limit).lean(),
    OrderModel.countDocuments(query),
  ]);

  return { orders: convertMongooseOrders(orders), total };
}

export async function getOrderStats() {
  const stats = await OrderModel.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$total.amount' },
      },
    },
  ]);

  const paymentStats = await OrderModel.aggregate([
    {
      $group: {
        _id: '$paymentStatus',
        count: { $sum: 1 },
      },
    },
  ]);

  return { stats, paymentStats };
}