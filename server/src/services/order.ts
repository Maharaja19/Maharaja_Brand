import { Types } from 'mongoose';
import { OrderModel } from '../models';
import { Order, OrderStatus, PaymentStatus, Money, OrderTimelineEvent } from '@maharaja-brands/shared';
import { generateOrderNumber } from '@maharaja-brands/shared';
import { reserveStock, releaseStock, confirmStockDeduction } from './inventory';
import { convertMongooseOrder, convertMongooseOrders } from '../utils/converters';

export interface CreateOrderServiceParams {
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
  const orderNumber = generateOrderNumber();

  // Reserve stock for all items
  for (const item of params.items) {
    await reserveStock({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      orderId: orderNumber,
      performedBy: 'system',
    });
  }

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

  const order = await OrderModel.create({
    orderNumber,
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
    timeline: initialTimeline,
    verification: {
      paymentVerified: false,
      customerContacted: false,
      addressVerified: false,
    },
  });

  return convertMongooseOrder(order.toObject());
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
  const order = await OrderModel.findByIdAndUpdate(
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
    { new: true }
  ).lean();

  if (order) {
    await confirmStockDeduction(
      order.items[0].productId.toString(),
      order.items[0].variantId.toString(),
      order.items[0].quantity,
      order.orderNumber,
      adminId
    );
  }

  return order ? convertMongooseOrder(order) : null;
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

  const allVerified = order.verification.paymentVerified && 
                      order.verification.customerContacted && 
                      order.verification.addressVerified;
  
  if (!allVerified) {
    throw new Error('All verifications must be completed before confirming order');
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

  return updatedOrder as Order | null;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  actorId: string,
  actorName: string,
  actor: 'admin' | 'system' = 'admin',
  note?: string
): Promise<Order | null> {
  const order = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: { status },
      $push: {
        timeline: {
          status,
          timestamp: new Date(),
          actor,
          actorId,
          actorName,
          note: note || `Status updated to ${status}`,
        },
      },
      ...(status === 'dispatched' && { $set: { dispatchedAt: new Date(), dispatchedBy: actorId } }),
      ...(status === 'delivered' && { $set: { deliveredAt: new Date(), deliveredBy: actorId } }),
      ...(status === 'completed' && { $set: { deliveredAt: new Date() } }),
      ...(status === 'cancelled' && { $set: { cancelledAt: new Date(), cancelledBy: actorId } }),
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
  const order = await OrderModel.findById(orderId).lean() as Order | null;
  if (!order) return null;

  // Release reserved stock
  for (const item of order.items) {
    await releaseStock({
      productId: item.productId.toString(),
      variantId: item.variantId.toString(),
      quantity: item.quantity,
      orderId: order.orderNumber,
      performedBy: actorId,
    });
  }

  const updatedOrder = await OrderModel.findByIdAndUpdate(
    orderId,
    {
      $set: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: actorId,
        cancellationReason: reason,
      },
      $push: {
        timeline: {
          status: 'cancelled',
          timestamp: new Date(),
          actor,
          actorId,
          actorName,
          note: `Order cancelled: ${reason}`,
        },
      },
    },
    { new: true }
  ).lean();

  return updatedOrder as Order | null;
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
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; total: number }> {
  const query: Record<string, unknown> = {};

  if (filters.status?.length) query.status = { $in: filters.status };
  if (filters.paymentStatus?.length) query.paymentStatus = { $in: filters.paymentStatus };
  if (filters.userId) query.userId = new Types.ObjectId(filters.userId);
  if (filters.dateFrom || filters.dateTo) {
    query.createdAt = {};
    if (filters.dateFrom) (query.createdAt as Record<string, Date>).$gte = filters.dateFrom;
    if (filters.dateTo) (query.createdAt as Record<string, Date>).$lte = filters.dateTo;
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    OrderModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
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