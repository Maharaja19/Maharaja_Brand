import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { OrderModel, ProductModel, StockLevelModel } from '../models';
import { createOrderSchema, createRazorpayOrderSchema, verifyPaymentSchema, updateOrderStatusSchema, adminVerifyOrderSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { createOrder, updateOrderPayment, verifyPayment, contactCustomer, verifyAddress, confirmOrder, updateOrderStatus, cancelOrder, getOrderById, getOrdersByUser, getOrders, getOrderStats } from '../services/order';
import { createRazorpayOrder, verifyPaymentSignature } from '../services/razorpay';
import { AuthenticatedRequest } from '../middleware/auth';
import { Money } from '@maharaja-brands/shared';
import {
  validatePackagingBreakdown,
  MeasurementUnit,
  PackagingOptionConfig,
  NormalizedPacketLine,
} from '../utils/packaging';

interface RawOrderItemInput {
  productId: string;
  variantId: string;
  quantity: number;
  packaging?: {
    requestedTotalValue: number;
    requestedUnit: MeasurementUnit;
    breakdown: Array<{ size: string; packetCount: number }>;
  };
}

interface PricedOrderItem {
  productId: string;
  productName: { ta: string; en: string };
  variantId: string;
  variantSize: string;
  variantSku: string;
  quantity: number;
  requestedTotalValue?: number;
  requestedUnit?: MeasurementUnit;
  totalPacketCount?: number;
  stockUnit?: MeasurementUnit;
  stockQuantityToConsume?: number;
  packagingBreakdown?: NormalizedPacketLine[];
  unitPrice: Money;
  totalPrice: Money;
  image?: string;
}

async function calculateOrderPricing(
  rawItems: RawOrderItemInput[]
): Promise<{ items: PricedOrderItem[]; subtotal: Money; discount: Money; deliveryCharge: Money; tax: Money; total: Money }> {
  const items: PricedOrderItem[] = [];
  let subtotalPaise = 0;

  for (const item of rawItems) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new AppError(400, 'INVALID_QUANTITY', 'Item quantity must be a positive integer');
    }

    const product = await ProductModel.findById(item.productId).lean();
    if (!product || !product.isActive) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product ${item.productId} not found or inactive`);
    }

    const variant = (product.variants as Array<{
      _id: Types.ObjectId;
      isActive: boolean;
      stock: number;
      size: string;
      unit: MeasurementUnit;
      sku: string;
      price: { regular: Money; sale?: Money };
    }>).find(v => v._id?.toString() === item.variantId);

    if (!variant || !variant.isActive) {
      throw new AppError(404, 'VARIANT_NOT_FOUND', `Variant ${item.variantId} not found or inactive`);
    }

    let stockQuantityToConsume = item.quantity;
    let packagingFields: Partial<PricedOrderItem> = {};
    let linePaise: number;
    let unitPaise: number;

    if (item.packaging) {
      const allowedOptions: PackagingOptionConfig[] = (product.packagingOptions && product.packagingOptions.length > 0)
        ? product.packagingOptions
        : product.variants.map(v => ({
            size: v.size,
            weightValue: parseFloat(v.size) || 0,
            unit: v.unit as MeasurementUnit,
            price: v.price.sale ?? v.price.regular,
            isActive: v.isActive,
          }));

      const validated = validatePackagingBreakdown({
        requestedTotalValue: item.packaging.requestedTotalValue,
        requestedUnit: item.packaging.requestedUnit,
        stockUnit: (product.stockUnit || variant.unit || 'g') as MeasurementUnit,
        allowedOptions,
        breakdown: item.packaging.breakdown,
      });

      // Server-authoritative inventory quantity = actual total weight * item.quantity (NEVER packet count)
      stockQuantityToConsume = validated.stockQuantityToConsume * item.quantity;

      // Compute price from authoritative configured packet prices when present, else variant effective price
      const allPacketsPriced = validated.breakdown.every(b => b.unitPrice && b.unitPrice.amount > 0);
      if (allPacketsPriced) {
        unitPaise = validated.breakdown.reduce(
          (sum, b) => sum + Math.round(b.unitPrice!.amount * 100) * b.packetCount,
          0
        );
      } else {
        const effectiveAmount = variant.price.sale?.amount !== undefined && variant.price.sale.amount >= 0
          ? variant.price.sale.amount
          : variant.price.regular.amount;
        unitPaise = Math.round(effectiveAmount * 100);
      }

      if (!Number.isFinite(unitPaise) || unitPaise <= 0) {
        throw new AppError(400, 'INVALID_PRICE', `Invalid price configured for ${product.name.en} (${variant.size})`);
      }

      linePaise = unitPaise * item.quantity;
      packagingFields = {
        requestedTotalValue: validated.requestedTotalValue * item.quantity,
        requestedUnit: validated.requestedUnit,
        totalPacketCount: validated.totalPacketCount * item.quantity,
        stockUnit: validated.stockUnit,
        stockQuantityToConsume,
        packagingBreakdown: validated.breakdown,
      };
    } else {
      const effectiveAmount = variant.price.sale?.amount !== undefined && variant.price.sale.amount >= 0
        ? variant.price.sale.amount
        : variant.price.regular.amount;

      unitPaise = Math.round(effectiveAmount * 100);
      if (!Number.isFinite(unitPaise) || unitPaise <= 0) {
        throw new AppError(400, 'INVALID_PRICE', `Invalid price configured for ${product.name.en} (${variant.size})`);
      }
      linePaise = unitPaise * item.quantity;
    }

    // Check authoritative StockLevelModel when present, accounting for existing reservations
    const stockLevel = await StockLevelModel.findOne({
      productId: product._id,
      variantId: variant._id,
    }).lean();

    const availableToSell = stockLevel
      ? Math.max(0, stockLevel.available - stockLevel.reserved)
      : variant.stock;

    if (availableToSell < stockQuantityToConsume) {
      throw new AppError(400, 'OUT_OF_STOCK', `${product.name.en} (${variant.size}) is out of stock`);
    }

    subtotalPaise += linePaise;

    items.push({
      productId: product._id.toString(),
      productName: product.name,
      variantId: variant._id.toString(),
      variantSize: variant.size,
      variantSku: variant.sku,
      quantity: item.quantity,
      ...packagingFields,
      unitPrice: { amount: unitPaise / 100, currency: 'INR' },
      totalPrice: { amount: linePaise / 100, currency: 'INR' },
      image: (product.images as Array<{ url: string }>)?.[0]?.url,
    });
  }

  if (subtotalPaise <= 0) {
    throw new AppError(400, 'INVALID_TOTAL', 'Order total must be greater than zero');
  }

  const subtotal: Money = { amount: subtotalPaise / 100, currency: 'INR' };
  const discount: Money = { amount: 0, currency: 'INR' };
  const deliveryCharge: Money = { amount: 0, currency: 'INR' };
  const tax: Money = { amount: 0, currency: 'INR' };
  const total: Money = { amount: subtotalPaise / 100, currency: 'INR' };

  return { items, subtotal, discount, deliveryCharge, tax, total };
}

export async function createRazorpayOrderForCheckout(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { orderId, items, receipt, notes } = createRazorpayOrderSchema.parse(req.body);

  let serverAmount: Money;
  let resolvedReceipt = receipt || `order_${req.user.id}_${Date.now()}`;
  const orderNotes: Record<string, string> = { userId: req.user.id, ...notes };

  if (orderId) {
    const existingOrder = await OrderModel.findById(orderId).lean();
    if (!existingOrder) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }
    if (existingOrder.userId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'Not authorized to pay for this order');
    }
    if (existingOrder.paymentStatus === 'completed' || existingOrder.verification?.paymentVerified) {
      throw new AppError(400, 'ALREADY_PAID', 'Order payment is already completed');
    }
    if (['cancelled', 'refunded'].includes(existingOrder.status)) {
      throw new AppError(400, 'INVALID_STATUS', 'Cannot initiate payment for a cancelled or refunded order');
    }
    if (!existingOrder.total?.amount || existingOrder.total.amount <= 0) {
      throw new AppError(400, 'INVALID_TOTAL', 'Order total must be greater than zero');
    }
    serverAmount = existingOrder.total;
    resolvedReceipt = receipt || existingOrder.orderNumber;
    orderNotes.orderId = existingOrder._id.toString();
  } else {
    const pricing = await calculateOrderPricing(items!);
    serverAmount = pricing.total;
  }

  const order = await createRazorpayOrder({
    amount: serverAmount,
    receipt: resolvedReceipt,
    notes: orderNotes,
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

  if (order.userId.toString() !== req.user.id) {
    throw new AppError(403, 'FORBIDDEN', 'Not authorized to verify payment for this order');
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
  const { items, subtotal, discount, deliveryCharge, tax, total } = await calculateOrderPricing(data.items);

  const order = await createOrder({
    userId: req.user.id,
    userName: req.user.name || 'Customer',
    userPhone: req.user.phone,
    items,
    subtotal,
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