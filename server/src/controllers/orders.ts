import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { OrderModel, ProductModel, StockLevelModel, InventoryMovementModel, UserModel, WebhookEventModel } from '../models';
import {
  createOrderSchema,
  createRazorpayOrderSchema,
  verifyPaymentSchema,
  updateOrderStatusSchema,
  adminVerifyOrderSchema,
  createStaffOrderSchema,
  updateOrderChargesSchema,
  addOrderNoteSchema,
  recordPaymentSchema,
  editOrderItemsSchema,
  modificationRequestSchema,
  resolveModificationRequestSchema,
} from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { createOrder, updateOrderPayment, verifyPayment, contactCustomer, verifyAddress, confirmOrder, updateOrderStatus, cancelOrder, getOrderById, getOrdersByUser, getOrders, getOrderStats } from '../services/order';
import { reserveStock, releaseStock } from '../services/inventory';
import { convertMongooseOrder } from '../utils/converters';
import { normalizeIndianPhone } from '../utils/phone';
import { createRazorpayOrder, verifyPaymentSignature, verifyWebhookSignature } from '../services/razorpay';
import { recordAuditLog } from '../services/audit';
import { AuthenticatedRequest } from '../middleware/auth';
import { Money, Permission } from '@maharaja-brands/shared';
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
    source: req.query.source ? (req.query.source as string).split(',') : undefined,
    deliveryType: (req.query.deliveryType === 'delivery' || req.query.deliveryType === 'pickup' ? req.query.deliveryType : undefined) as 'delivery' | 'pickup' | undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    userId: req.query.userId as string,
    dateFrom: req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined,
    dateTo: req.query.dateTo ? new Date(req.query.dateTo as string) : undefined,
    sortBy: (['createdAt', 'total', 'orderNumber'].includes(String(req.query.sortBy)) ? req.query.sortBy : undefined) as 'createdAt' | 'total' | 'orderNumber' | undefined,
    sortOrder: (req.query.sortOrder === 'asc' || req.query.sortOrder === 'desc' ? req.query.sortOrder : undefined) as 'asc' | 'desc' | undefined,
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

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'order.status.update',
    resourceType: 'order',
    resourceId: id,
    metadata: { status, note },
    req,
  });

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

  // Enforce per-action permission so Mother/staff can contact customers & verify addresses without payment-verification rights
  const actionPermissionMap: Record<string, Permission> = {
    'verify-payment': 'orders:verify-payment',
    'contact-customer': 'orders:contact-customer',
    'verify-address': 'orders:verify-address',
    confirm: 'orders:confirm',
  };
  const requiredPerm = actionPermissionMap[action];
  if (!requiredPerm || !req.admin!.permissions.includes(requiredPerm)) {
    throw new AppError(403, 'FORBIDDEN', `Missing required permission: ${requiredPerm}`);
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

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: `order.verify.${action}`,
    resourceType: 'order',
    resourceId: id,
    metadata: { status: order.status },
    req,
  });

  res.json({
    success: true,
    data: order,
  });
}

export async function adminCreateOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = createStaffOrderSchema.parse(req.body);

  let customer = null;
  if (data.customerId) {
    customer = await UserModel.findById(data.customerId);
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
    }
  } else {
    const normalizedPhone = normalizeIndianPhone(data.customerPhone!);
    customer = await UserModel.findOne({ phone: normalizedPhone });
    if (!customer) {
      // Staff-created customer records remain unverified until OTP verification
      customer = await UserModel.create({
        phone: normalizedPhone,
        name: data.customerName || 'Customer',
        language: 'ta',
        isActive: true,
        isVerified: false,
        createdByShop: true,
        createdByAdminId: req.admin!.id,
      });
    }
  }

  const pricing = await calculateOrderPricing(data.items);
  const subtotalPaise = Math.round(pricing.subtotal.amount * 100);
  const deliveryPaise = Math.round((data.deliveryCharge ?? 0) * 100);
  const discountPaise = Math.round((data.discount ?? 0) * 100);

  if (discountPaise > subtotalPaise) {
    throw new AppError(400, 'INVALID_DISCOUNT', 'Discount cannot exceed order subtotal');
  }

  const totalPaise = Math.max(0, subtotalPaise - discountPaise + deliveryPaise);
  if (totalPaise <= 0) {
    throw new AppError(400, 'INVALID_TOTAL', 'Order total must be greater than zero');
  }

  const order = await createOrder({
    source: data.source,
    createdBy: { id: req.admin!.id, role: 'admin', name: req.admin!.name },
    initialNote: data.note,
    userId: customer.id,
    userName: customer.name || data.customerName || 'Customer',
    userPhone: customer.phone,
    items: pricing.items,
    subtotal: pricing.subtotal,
    discount: { amount: discountPaise / 100, currency: 'INR' },
    deliveryCharge: { amount: deliveryPaise / 100, currency: 'INR' },
    tax: { amount: 0, currency: 'INR' },
    total: { amount: totalPaise / 100, currency: 'INR' },
    paymentMethod: data.paymentMethod,
    deliveryType: data.deliveryType,
    deliveryAddress: data.deliveryAddress,
    pickupAddress: data.pickupAddress,
    deliveryInstructions: data.deliveryInstructions,
  });

  res.status(201).json({ success: true, data: order });
}

export async function adminUpdateOrderCharges(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const data = updateOrderChargesSchema.parse(req.body);

  const order = await OrderModel.findById(id).lean();
  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }
  if (['completed', 'cancelled', 'refunded'].includes(order.status)) {
    throw new AppError(400, 'INVALID_STATUS', `Cannot modify charges for order in status ${order.status}`);
  }

  const subtotalPaise = Math.round(order.subtotal.amount * 100);
  const deliveryPaise = data.deliveryCharge !== undefined
    ? Math.round(data.deliveryCharge * 100)
    : Math.round((order.deliveryCharge?.amount || 0) * 100);
  const discountPaise = data.discount !== undefined
    ? Math.round(data.discount * 100)
    : Math.round((order.discount?.amount || 0) * 100);

  if (discountPaise > subtotalPaise) {
    throw new AppError(400, 'INVALID_DISCOUNT', 'Discount cannot exceed order subtotal');
  }

  const totalPaise = Math.max(0, subtotalPaise - discountPaise + deliveryPaise);
  const updatedBy = { id: req.admin!.id, role: 'admin' as const, name: req.admin!.name };

  const updated = await OrderModel.findByIdAndUpdate(
    id,
    {
      $set: {
        deliveryCharge: { amount: deliveryPaise / 100, currency: 'INR' },
        discount: { amount: discountPaise / 100, currency: 'INR' },
        total: { amount: totalPaise / 100, currency: 'INR' },
        updatedBy,
      },
      $push: {
        timeline: {
          status: order.status,
          timestamp: new Date(),
          actor: 'admin',
          actorId: req.admin!.id,
          actorName: req.admin!.name,
          note: data.note || `Updated charges: delivery ₹${deliveryPaise / 100}, discount ₹${discountPaise / 100}`,
        },
      },
    },
    { new: true }
  ).lean();

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'order.charges.update',
    resourceType: 'order',
    resourceId: id,
    metadata: { deliveryCharge: deliveryPaise / 100, discount: discountPaise / 100, total: totalPaise / 100 },
    req,
  });

  res.json({ success: true, data: convertMongooseOrder(updated!) });
}

export async function adminAddOrderNote(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { text } = addOrderNoteSchema.parse(req.body);

  const updated = await OrderModel.findByIdAndUpdate(
    id,
    {
      $set: { updatedBy: { id: req.admin!.id, role: 'admin', name: req.admin!.name } },
      $push: {
        notes: {
          authorId: req.admin!.id,
          authorName: req.admin!.name,
          text,
          createdAt: new Date(),
        },
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }

  res.status(201).json({ success: true, data: convertMongooseOrder(updated) });
}

export async function adminRecordPayment(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const data = recordPaymentSchema.parse(req.body);

  const order = await OrderModel.findById(id).lean();
  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }
  if (['cancelled', 'refunded'].includes(order.status)) {
    throw new AppError(400, 'INVALID_STATUS', `Cannot record payment for order in status ${order.status}`);
  }

  // Idempotent guard if reference is supplied
  const existingRecords = (order.paymentRecords || []) as Array<{ reference?: string; amount: Money }>;
  if (data.reference && existingRecords.some(r => r.reference === data.reference)) {
    res.json({ success: true, data: convertMongooseOrder(order) });
    return;
  }

  const newRecord = {
    method: data.method,
    amount: { amount: Math.round(data.amount * 100) / 100, currency: 'INR' as const },
    ...(data.reference && { reference: data.reference }),
    recordedBy: req.admin!.id,
    recordedByName: req.admin!.name,
    recordedAt: new Date(),
    ...(data.note && { note: data.note }),
  };

  const paidPaise = existingRecords.reduce((sum, r) => sum + Math.round(r.amount.amount * 100), 0)
    + Math.round(newRecord.amount.amount * 100);
  const totalPaise = Math.round(order.total.amount * 100);
  const isFullyPaid = paidPaise >= totalPaise;

  const updated = await OrderModel.findByIdAndUpdate(
    id,
    {
      $set: {
        updatedBy: { id: req.admin!.id, role: 'admin', name: req.admin!.name },
        ...(isFullyPaid && { paymentStatus: 'completed' }),
      },
      $push: {
        paymentRecords: newRecord,
        timeline: {
          status: order.status,
          timestamp: new Date(),
          actor: 'admin',
          actorId: req.admin!.id,
          actorName: req.admin!.name,
          note: data.note || `Payment recorded: ₹${newRecord.amount.amount} via ${data.method}${data.reference ? ` (ref: ${data.reference})` : ''}`,
        },
      },
    },
    { new: true }
  ).lean();

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'order.payment.record',
    resourceType: 'order',
    resourceId: id,
    metadata: { method: data.method, amount: newRecord.amount.amount, reference: data.reference, isFullyPaid },
    req,
  });

  res.json({ success: true, data: convertMongooseOrder(updated!) });
}

export async function adminEditOrderItems(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const data = editOrderItemsSchema.parse(req.body);

  const session = await OrderModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    let updatedDoc: Parameters<typeof convertMongooseOrder>[0] | null = null;

    await session.withTransaction(async () => {
      const existing = await OrderModel.findById(id).session(session).lean();
      if (!existing) {
        throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
      }

      if (['preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(existing.status)) {
        throw new AppError(400, 'ORDER_LOCKED', `Order items cannot be edited in status ${existing.status}`);
      }

      if (existing.verification?.paymentVerified) {
        throw new AppError(400, 'ORDER_LOCKED', 'Cannot edit items after payment verification has deducted stock');
      }

      // Release previous reservations inside the transaction (using edit-scoped movement logs)
      for (const oldItem of existing.items) {
        const oldQty = (oldItem as { stockQuantityToConsume?: number }).stockQuantityToConsume ?? oldItem.quantity;
        const released = await StockLevelModel.findOneAndUpdate(
          {
            productId: oldItem.productId,
            variantId: oldItem.variantId,
            reserved: { $gte: oldQty },
          },
          { $inc: { reserved: -oldQty }, $set: { lastUpdated: new Date() } },
          { new: true, session }
        );
        if (!released) {
          throw new AppError(400, 'STOCK_RELEASE_FAILED', `Insufficient reserved stock to edit item ${oldItem.variantSku}`);
        }
        await InventoryMovementModel.create([{
          productId: oldItem.productId,
          variantId: oldItem.variantId,
          type: 'return',
          quantity: oldQty,
          reason: `Order edit release for order ${existing.orderNumber}`,
          referenceType: 'order',
          referenceId: existing._id,
          performedBy: req.admin!.id,
        }], { session });
      }

      // Re-price and validate new items server-side (including wholesale packaging)
      const pricing = await calculateOrderPricing(data.items);

      for (const newItem of pricing.items) {
        const newQty = newItem.stockQuantityToConsume ?? newItem.quantity;
        const reserved = await StockLevelModel.findOneAndUpdate(
          {
            productId: new Types.ObjectId(newItem.productId),
            variantId: new Types.ObjectId(newItem.variantId),
            $expr: { $gte: [{ $subtract: ['$available', '$reserved'] }, newQty] },
          },
          { $inc: { reserved: newQty }, $set: { lastUpdated: new Date() } },
          { new: true, session }
        );
        if (!reserved) {
          throw new AppError(400, 'OUT_OF_STOCK', `Insufficient stock for ${newItem.productName.en} (${newItem.variantSize})`);
        }
        await InventoryMovementModel.create([{
          productId: new Types.ObjectId(newItem.productId),
          variantId: new Types.ObjectId(newItem.variantId),
          type: 'out',
          quantity: newQty,
          reason: `Order edit reserve for order ${existing.orderNumber}`,
          referenceType: 'order',
          referenceId: existing._id,
          performedBy: req.admin!.id,
        }], { session });
      }

      const subtotalPaise = Math.round(pricing.subtotal.amount * 100);
      const deliveryPaise = Math.round((existing.deliveryCharge?.amount || 0) * 100);
      const discountPaise = Math.min(subtotalPaise, Math.round((existing.discount?.amount || 0) * 100));
      const totalPaise = Math.max(0, subtotalPaise - discountPaise + deliveryPaise);

      updatedDoc = await OrderModel.findByIdAndUpdate(
        id,
        {
          $set: {
            items: pricing.items,
            subtotal: pricing.subtotal,
            discount: { amount: discountPaise / 100, currency: 'INR' },
            total: { amount: totalPaise / 100, currency: 'INR' },
            updatedBy: { id: req.admin!.id, role: 'admin', name: req.admin!.name },
          },
          $push: {
            timeline: {
              status: existing.status,
              timestamp: new Date(),
              actor: 'admin',
              actorId: req.admin!.id,
              actorName: req.admin!.name,
              note: data.note || 'Order items edited by staff',
            },
          },
        },
        { new: true, session }
      ).lean() as unknown as Parameters<typeof convertMongooseOrder>[0] | null;
    });

    res.json({ success: true, data: convertMongooseOrder(updatedDoc!) });
  } finally {
    await session.endSession();
  }
}

export async function requestOrderModification(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order ID');
  }

  const { message } = modificationRequestSchema.parse(req.body);

  const order = await OrderModel.findById(id).lean();
  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }
  if (order.userId.toString() !== req.user.id) {
    throw new AppError(403, 'FORBIDDEN', 'Not authorized to request modification for this order');
  }
  if (['dispatched', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)) {
    throw new AppError(400, 'MODIFICATION_NOT_ALLOWED', `Cannot request modification for order in status ${order.status}`);
  }

  const updated = await OrderModel.findByIdAndUpdate(
    id,
    {
      $push: {
        modificationRequests: {
          requestedBy: req.user.id,
          requestedByName: order.userName,
          requestedAt: new Date(),
          message,
          status: 'pending',
          previousSubtotal: order.subtotal,
          previousTotal: order.total,
        },
        timeline: {
          status: order.status,
          timestamp: new Date(),
          actor: 'customer',
          actorId: req.user.id,
          actorName: order.userName,
          note: `Modification requested: ${message}`,
        },
      },
    },
    { new: true }
  ).lean();

  res.status(201).json({
    success: true,
    data: convertMongooseOrder(updated!),
  });
}

export async function adminResolveModificationRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id, requestId } = req.params;
  const { decision, resolutionNote } = resolveModificationRequestSchema.parse(req.body);

  if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(requestId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid order or modification request ID');
  }

  const order = await OrderModel.findById(id).lean();
  if (!order) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  }
  if (['dispatched', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded'].includes(order.status)) {
    throw new AppError(400, 'MODIFICATION_NOT_ALLOWED', `Cannot resolve modification request for order in status ${order.status}`);
  }

  const reqEntry = (order.modificationRequests || []).find(
    (r) => String((r as { _id?: Types.ObjectId })._id) === requestId
  );
  if (!reqEntry) {
    throw new AppError(404, 'MODIFICATION_REQUEST_NOT_FOUND', 'Modification request not found');
  }
  if (reqEntry.status !== 'pending') {
    throw new AppError(400, 'ALREADY_RESOLVED', `Modification request has already been ${reqEntry.status}`);
  }

  const updated = await OrderModel.findOneAndUpdate(
    {
      _id: id,
      modificationRequests: {
        $elemMatch: { _id: new Types.ObjectId(requestId), status: 'pending' },
      },
    },
    {
      $set: {
        'modificationRequests.$.status': decision,
        'modificationRequests.$.resolvedBy': req.admin!.id,
        'modificationRequests.$.resolvedAt': new Date(),
        ...(resolutionNote && { 'modificationRequests.$.resolutionNote': resolutionNote }),
        updatedBy: { id: req.admin!.id, role: 'admin', name: req.admin!.name },
      },
      $push: {
        timeline: {
          status: order.status,
          timestamp: new Date(),
          actor: 'admin',
          actorId: req.admin!.id,
          actorName: req.admin!.name,
          note: `Modification request ${decision}${resolutionNote ? `: ${resolutionNote}` : ''}`,
        },
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError(409, 'ALREADY_RESOLVED', 'Modification request was already resolved');
  }

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: `order.modification_request.${decision}`,
    resourceType: 'order',
    resourceId: id,
    metadata: { requestId, decision, previousTotal: reqEntry.previousTotal.amount },
    req,
  });

  res.json({
    success: true,
    data: convertMongooseOrder(updated),
  });
}

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        status?: string;
        notes?: Record<string, string>;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        notes?: Record<string, string>;
      };
    };
  };
}

/**
 * Razorpay webhook handler (FR-PAY-003, NFR-SEC-007).
 * Expects exact raw JSON Buffer from express.raw() before express.json()/sanitizeBody.
 */
export async function handleRazorpayWebhook(req: Request, res: Response): Promise<void> {
  const signature = req.headers['x-razorpay-signature'];
  if (typeof signature !== 'string' || !signature.trim()) {
    throw new AppError(400, 'MISSING_SIGNATURE', 'Missing Razorpay webhook signature');
  }

  if (!Buffer.isBuffer(req.body)) {
    throw new AppError(400, 'RAW_BODY_REQUIRED', 'Webhook raw request body is required for signature verification');
  }

  if (!verifyWebhookSignature(req.body, signature.trim())) {
    await recordAuditLog({
      actorRole: 'webhook',
      actorName: 'razorpay',
      action: 'webhook.razorpay.invalid_signature',
      resourceType: 'webhook',
      metadata: { reason: 'signature_mismatch' },
      req,
    });
    throw new AppError(401, 'INVALID_SIGNATURE', 'Invalid Razorpay webhook signature');
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(req.body.toString('utf8')) as RazorpayWebhookPayload;
  } catch {
    throw new AppError(400, 'INVALID_PAYLOAD', 'Malformed webhook JSON payload');
  }

  const eventType = typeof parsed.event === 'string' ? parsed.event : '';
  if (!eventType) {
    throw new AppError(400, 'INVALID_PAYLOAD', 'Webhook event type is required');
  }

  const paymentEntity = parsed.payload?.payment?.entity;
  const orderEntity = parsed.payload?.order?.entity;
  const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
  const razorpayPaymentId = paymentEntity?.id;
  const notesOrderId = paymentEntity?.notes?.orderId || orderEntity?.notes?.orderId;

  const headerEventId = req.headers['x-razorpay-event-id'];
  const eventId = (typeof headerEventId === 'string' && headerEventId.trim())
    ? headerEventId.trim()
    : `${eventType}:${razorpayOrderId || 'none'}:${razorpayPaymentId || 'none'}`;

  // Atomic claim-and-process lifecycle: prevents concurrent duplicate processing
  // while allowing failed or stale (>5m) attempts to be retried safely.
  const staleCutoff = new Date(Date.now() - 5 * 60 * 1000);
  let claimedEventId: string | null = null;
  try {
    await WebhookEventModel.create({
      provider: 'razorpay',
      eventId,
      eventType,
      razorpayOrderId,
      razorpayPaymentId,
      status: 'processing',
      processedAt: new Date(),
    });
    claimedEventId = eventId;
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code !== 11000) throw err;

    const existing = await WebhookEventModel.findOne({ provider: 'razorpay', eventId }).lean();
    if (existing && (existing.status === 'processed' || existing.status === 'ignored')) {
      res.json({ success: true, data: { duplicate: true, eventId } });
      return;
    }

    // Attempt atomic reclaim if previous attempt failed or went stale
    const reclaimed = await WebhookEventModel.findOneAndUpdate(
      {
        provider: 'razorpay',
        eventId,
        $or: [
          { status: 'failed' },
          { status: 'processing', processedAt: { $lt: staleCutoff } },
        ],
      },
      { $set: { status: 'processing', processedAt: new Date(), note: 'Retrying webhook processing' } },
      { new: true }
    ).lean();

    if (!reclaimed) {
      res.status(409).json({
        success: false,
        error: { code: 'WEBHOOK_IN_PROGRESS', message: 'Webhook event is currently being processed' },
      });
      return;
    }
    claimedEventId = eventId;
  }

  try {
    // Only handle supported payment lifecycle events
    if (!['payment.captured', 'order.paid', 'payment.failed'].includes(eventType)) {
      await WebhookEventModel.updateOne(
        { provider: 'razorpay', eventId: claimedEventId },
        { $set: { status: 'ignored', note: 'Unhandled event type', processedAt: new Date() } }
      );
      res.json({ success: true, data: { ignored: true, eventId } });
      return;
    }

    if (!razorpayOrderId) {
      throw new AppError(400, 'INVALID_PAYLOAD', 'Webhook payload missing Razorpay order ID');
    }

    const order = await OrderModel.findOne({ razorpayOrderId }).lean();
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'No order associated with Razorpay order ID');
    }

    // Validate optional orderId association in notes
    if (notesOrderId && notesOrderId !== order._id.toString()) {
      throw new AppError(400, 'ORDER_ASSOCIATION_MISMATCH', 'Webhook orderId metadata does not match order');
    }

    // Validate amount when supplied by provider (integer paise)
    const expectedPaise = Math.round(order.total.amount * 100);
    const receivedPaise = typeof paymentEntity?.amount === 'number'
      ? paymentEntity.amount
      : orderEntity?.amount;
    if (eventType !== 'payment.failed' && typeof receivedPaise === 'number' && receivedPaise !== expectedPaise) {
      throw new AppError(400, 'AMOUNT_MISMATCH', 'Webhook payment amount does not match order total');
    }

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (order.paymentStatus !== 'completed') {
        await updateOrderPayment(
          order._id.toString(),
          razorpayPaymentId || order.razorpayPaymentId || '',
          signature.trim()
        );
      }
      if (!order.verification?.paymentVerified) {
        await verifyPayment(order._id.toString(), 'razorpay-webhook', 'Razorpay Webhook');
      }
    } else if (eventType === 'payment.failed') {
      if (!['completed', 'refunded'].includes(order.paymentStatus)) {
        await OrderModel.findByIdAndUpdate(order._id, {
          $set: {
            razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId || '',
            paymentStatus: 'failed',
          },
          $push: {
            timeline: {
              status: order.status,
              timestamp: new Date(),
              actor: 'system',
              note: 'Payment failed via Razorpay webhook',
            },
          },
        });
      }
    }

    await WebhookEventModel.updateOne(
      { provider: 'razorpay', eventId: claimedEventId },
      { $set: { orderId: order._id.toString(), status: 'processed', processedAt: new Date() } }
    );

    await recordAuditLog({
      actorRole: 'webhook',
      actorName: 'razorpay',
      action: `webhook.razorpay.${eventType}`,
      resourceType: 'order',
      resourceId: order._id.toString(),
      metadata: { eventId, razorpayOrderId, razorpayPaymentId, amountPaise: receivedPaise },
      req,
    });

    res.json({ success: true, data: { processed: true, eventId } });
  } catch (err) {
    // Mark failed so Razorpay retries can safely reclaim and reprocess
    const note = err instanceof AppError ? err.code : 'Processing error';
    await WebhookEventModel.updateOne(
      { provider: 'razorpay', eventId: claimedEventId },
      { $set: { status: 'failed', note, processedAt: new Date() } }
    );
    throw err;
  }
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

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'order.cancel',
    resourceType: 'order',
    resourceId: id,
    metadata: { reason: reason || 'Cancelled by admin' },
    req,
  });

  res.json({
    success: true,
    data: order,
  });
}