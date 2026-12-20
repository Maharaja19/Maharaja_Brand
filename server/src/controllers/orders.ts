import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { OrderModel, ProductModel } from '../models';
import { createOrderSchema, createRazorpayOrderSchema, verifyPaymentSchema, updateOrderStatusSchema, adminVerifyOrderSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { createOrder, updateOrderPayment, verifyPayment, contactCustomer, verifyAddress, confirmOrder, updateOrderStatus, cancelOrder, getOrderById, getOrdersByUser, getOrders, getOrderStats } from '../services/order';
import { createRazorpayOrder, verifyPaymentSignature } from '../services/razorpay';
import { AuthenticatedRequest } from '../middleware/auth';
import { Money } from '@maharaja-brands/shared';

export async function createRazorpayOrderForCheckout(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { amount, receipt, notes } = createRazorpayOrderSchema.parse(req.body);

  const order = await createRazorpayOrder({
    amount,
    receipt: receipt || `order_${req.user.id}_${Date.now()}`,
    notes: {
      userId: req.user.id,
      ...notes,
    },
  });

  res.json({
    success: true,
    data: {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
    },
  });
}

export async function verifyRazorpayPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = verifyPaymentSchema.parse(req.body);

  const isValid = verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature });

  if (!isValid) {
    throw new AppError(400, 'INVALID_SIGNATURE', 'Invalid payment signature');
  }

  const order = await OrderModel.findOne({ razorpayOrderId }).lean();

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  await updateOrderPayment((order._id as Types.ObjectId).toString(), razorpayPaymentId, razorpaySignature);

  res.json({
    success: true,
    data: { message: 'Payment verified successfully' },
  });
}

export async function placeOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const data = createOrderSchema.parse(req.body);

  const items = [];
  let subtotal = 0;

  for (const item of data.items) {
    const product = await ProductModel.findById(item.productId).lean();
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ${item.productId} not found`);
    }

    const variant = (product.variants as Array<{ _id: Types.ObjectId; isActive: boolean; stock: number; size: string; sku: string; price: { regular: Money; sale?: Money } }>).find(v => v._id?.toString() === item.variantId);
    if (!variant) {
      throw new AppError(404, 'VARIANT_NOT_FOUND', `Variant ${item.variantId} not found`);
    }

    if (!variant.isActive || variant.stock < item.quantity) {
      throw new AppError(400, 'OUT_OF_STOCK', `${product.name.en} (${variant.size}) is out of stock`);
    }

    const unitPrice: Money = variant.price.regular;
    const totalPrice: Money = { amount: variant.price.regular.amount * item.quantity, currency: 'INR' };

    items.push({
      productId: product._id.toString(),
      productName: product.name,
      variantId: variant._id.toString(),
      variantSize: variant.size,
      variantSku: variant.sku,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
      image: (product.images as Array<{ url: string }>)?.[0]?.url,
    });

    subtotal += totalPrice.amount;
  }

  const discount: Money = { amount: 0, currency: 'INR' };
  const deliveryCharge: Money = { amount: 0, currency: 'INR' };
  const tax: Money = { amount: 0, currency: 'INR' };
  const total: Money = { amount: subtotal - discount.amount + deliveryCharge.amount + tax.amount, currency: 'INR' };

  const order = await createOrder({
    userId: req.user.id,
    userName: req.user.name || 'Customer',
    userPhone: req.user.phone,
    items,
    subtotal: { amount: subtotal, currency: 'INR' },
    discount,
    deliveryCharge,
    tax,
    total,
    paymentMethod: data.paymentMethod,
    deliveryType: data.deliveryType,
    deliveryAddress: data.deliveryAddress,
    pickupAddress: data.pickupAddress,
    deliveryInstructions: data.deliveryInstructions,
    razorpayOrderId: data.razorpayOrderId,
  });

  res.status(201).json({
    success: true,
    data: order,
  });
}

export async function getMyOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  const orders = await getOrdersByUser(req.user.id, page, limit);

  res.json({
    success: true,
    data: orders,
  });
}

export async function getOrderDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  const order = await getOrderById(id);

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  if (order.userId.toString() !== req.user.id && !req.admin) {
    throw new AppError(403, 'FORBIDDEN', 'Not authorized to view this order');
  }

  res.json({
    success: true,
    data: order,
  });
}

export async function cancelMyOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;
  const { reason } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  const order = await getOrderById(id);

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  if (order.userId.toString() !== req.user.id) {
    throw new AppError(403, 'FORBIDDEN', 'Not authorized to cancel this order');
  }

  if (['completed', 'delivered', 'cancelled', 'refunded'].includes(order.status)) {
    throw new AppError(400, 'INVALID_STATUS', 'Cannot cancel order in current status');
  }

  await cancelOrder(id, req.user.id, req.user.name || 'Customer', reason || 'Cancelled by customer', 'customer');

  res.json({
    success: true,
    data: { message: 'Order cancelled successfully' },
  });
}

import { OrderStatus, PaymentStatus } from '@maharaja-brands/shared';

export async function adminGetOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
  const filters = {
    status: req.query.status ? (req.query.status as string).split(',') as OrderStatus[] : undefined,
    paymentStatus: req.query.paymentStatus ? (req.query.paymentStatus as string).split(',') as PaymentStatus[] : undefined,
    userId: req.query.userId as string,
    dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
    dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
    page: parseInt(req.query.page as string) || 1,
    limit: parseInt(req.query.limit as string) || 20,
  };

  const { orders, total } = await getOrders(filters);

  res.json({
    success: true,
    data: orders,
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  });
}

export async function adminGetOrderStats(req: AuthenticatedRequest, res: Response): Promise<void> {
  const stats = await getOrderStats();
  res.json({ success: true, data: stats });
}

export async function adminGetOrderDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  const order = await getOrderById(id);

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  res.json({
    success: true,
    data: order,
  });
}

export async function adminUpdateOrderStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { status, note } = updateOrderStatusSchema.parse(req.body);

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  const order = await updateOrderStatus(id, status, req.admin!.id, req.admin!.name, 'admin', note);

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  res.json({
    success: true,
    data: order,
  });
}

export async function adminVerifyOrderAction(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { action } = adminVerifyOrderSchema.parse(req.body);

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  let order;
  switch (action) {
    case 'verify-payment':
      order = await verifyPayment(id, req.admin!.id, req.admin!.name);
      break;
    case 'contact-customer':
      order = await contactCustomer(id, req.admin!.id, req.admin!.name);
      break;
    case 'verify-address':
      order = await verifyAddress(id, req.admin!.id, req.admin!.name);
      break;
    case 'confirm':
      order = await confirmOrder(id, req.admin!.id, req.admin!.name);
      break;
    default:
      throw new AppError(400, 'INVALID_ACTION', 'Invalid action');
  }

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  res.json({
    success: true,
    data: order,
  });
}

export async function adminCancelOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { reason } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  const order = await cancelOrder(id, req.admin!.id, req.admin!.name, reason || 'Cancelled by admin', 'admin');

  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  res.json({
    success: true,
    data: order,
  });
}