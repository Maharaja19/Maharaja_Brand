import { ClientSession, Types } from 'mongoose';
import { StockLevelModel, InventoryMovementModel, ProductModel } from '../models';
import { ProductVariant } from '@maharaja-brands/shared';
import { AppError } from '../middleware/errorHandler';

function toOrderObjectId(orderId: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(orderId)) {
    throw new Error(`Invalid order ObjectId reference: ${orderId}`);
  }
  return new Types.ObjectId(orderId);
}

const RESERVE_REASON_PREFIX = 'Reserved for order ';
const RELEASE_REASON_PREFIX = 'Released from order ';
const CONFIRM_REASON_PREFIX = 'Confirmed deduction for order ';

export interface StockCheckResult {
  available: boolean;
  variantId: string;
  requested: number;
  availableStock: number;
  reservedStock: number;
}

export interface ReserveStockParams {
  productId: string;
  variantId: string;
  quantity: number;
  orderId: string;
  performedBy: string;
}

export interface ReleaseStockParams {
  productId: string;
  variantId: string;
  quantity: number;
  orderId: string;
  performedBy: string;
}

export interface AdjustStockParams {
  productId: string;
  variantId: string;
  quantity: number;
  type: 'in' | 'out' | 'adjustment' | 'return' | 'waste';
  reason: string;
  performedBy: string;
  referenceType?: 'order' | 'purchase' | 'adjustment' | 'return';
  referenceId?: string;
  batchNumber?: string;
  expiryDate?: Date;
}

export async function checkStock(
  variantId: string,
  quantity: number
): Promise<StockCheckResult> {
  const stockLevel = await StockLevelModel.findOne({ variantId: new Types.ObjectId(variantId) }).lean();
  
  if (!stockLevel) {
    return {
      available: false,
      variantId,
      requested: quantity,
      availableStock: 0,
      reservedStock: 0,
    };
  }

  const available = stockLevel.available - stockLevel.reserved;
  
  return {
    available: available >= quantity,
    variantId,
    requested: quantity,
    availableStock: stockLevel.available,
    reservedStock: stockLevel.reserved,
  };
}

export async function checkMultipleStock(
  items: { variantId: string; quantity: number }[]
): Promise<StockCheckResult[]> {
  const results = await Promise.all(
    items.map(item => checkStock(item.variantId, item.quantity))
  );
  return results;
}

export async function reserveStock(params: ReserveStockParams, externalSession?: ClientSession): Promise<boolean> {
  if (params.quantity <= 0) {
    throw new Error('Reservation quantity must be positive');
  }

  const orderObjectId = toOrderObjectId(params.orderId);
  const productObjectId = new Types.ObjectId(params.productId);
  const variantObjectId = new Types.ObjectId(params.variantId);
  const reason = `${RESERVE_REASON_PREFIX}${params.orderId}`;

  const run = async (session: ClientSession): Promise<boolean> => {
    const existing = await InventoryMovementModel.findOne({
      referenceType: 'order',
      referenceId: orderObjectId,
      productId: productObjectId,
      variantId: variantObjectId,
      type: 'out',
      reason,
    }).session(session).lean();

    if (existing) {
      return true;
    }

    const stockLevel = await StockLevelModel.findOneAndUpdate(
      {
        productId: productObjectId,
        variantId: variantObjectId,
        $expr: { $gte: [{ $subtract: ['$available', '$reserved'] }, params.quantity] },
      },
      {
        $inc: { reserved: params.quantity },
        $set: { lastUpdated: new Date() },
      },
      { new: true, session }
    );

    if (!stockLevel) {
      throw new AppError(400, 'OUT_OF_STOCK', `Insufficient stock for variant ${params.variantId}`);
    }

    await InventoryMovementModel.create([{
      productId: productObjectId,
      variantId: variantObjectId,
      type: 'out',
      quantity: params.quantity,
      reason,
      referenceType: 'order',
      referenceId: orderObjectId,
      performedBy: params.performedBy,
    }], { session });

    return true;
  };

  if (externalSession) {
    return run(externalSession);
  }

  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    let result = false;
    await session.withTransaction(async () => {
      result = await run(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function releaseStock(params: ReleaseStockParams, externalSession?: ClientSession): Promise<void> {
  if (params.quantity <= 0) {
    throw new Error('Release quantity must be positive');
  }

  const orderObjectId = toOrderObjectId(params.orderId);
  const productObjectId = new Types.ObjectId(params.productId);
  const variantObjectId = new Types.ObjectId(params.variantId);
  const reason = `${RELEASE_REASON_PREFIX}${params.orderId}`;

  const run = async (session: ClientSession): Promise<void> => {
    const existing = await InventoryMovementModel.findOne({
      referenceType: 'order',
      referenceId: orderObjectId,
      productId: productObjectId,
      variantId: variantObjectId,
      type: 'return',
      reason,
    }).session(session).lean();

    if (existing) {
      return;
    }

    const updated = await StockLevelModel.findOneAndUpdate(
      {
        productId: productObjectId,
        variantId: variantObjectId,
        reserved: { $gte: params.quantity },
      },
      {
        $inc: { reserved: -params.quantity },
        $set: { lastUpdated: new Date() },
      },
      { new: true, session }
    );

    if (!updated) {
      throw new Error(`Insufficient reserved stock to release for variant ${params.variantId}`);
    }

    await InventoryMovementModel.create([{
      productId: productObjectId,
      variantId: variantObjectId,
      type: 'return',
      quantity: params.quantity,
      reason,
      referenceType: 'order',
      referenceId: orderObjectId,
      performedBy: params.performedBy,
    }], { session });
  };

  if (externalSession) {
    await run(externalSession);
    return;
  }

  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      await run(session);
    });
  } finally {
    await session.endSession();
  }
}

export async function confirmStockDeduction(
  productId: string,
  variantId: string,
  quantity: number,
  orderId: string,
  performedBy: string,
  externalSession?: ClientSession
): Promise<void> {
  if (quantity <= 0) {
    throw new Error('Deduction quantity must be positive');
  }

  const orderObjectId = toOrderObjectId(orderId);
  const productObjectId = new Types.ObjectId(productId);
  const variantObjectId = new Types.ObjectId(variantId);
  const reason = `${CONFIRM_REASON_PREFIX}${orderId}`;

  const run = async (session: ClientSession): Promise<void> => {
    const existing = await InventoryMovementModel.findOne({
      referenceType: 'order',
      referenceId: orderObjectId,
      productId: productObjectId,
      variantId: variantObjectId,
      type: 'out',
      reason,
    }).session(session).lean();

    if (existing) {
      return;
    }

    const updatedStock = await StockLevelModel.findOneAndUpdate(
      {
        productId: productObjectId,
        variantId: variantObjectId,
        available: { $gte: quantity },
        reserved: { $gte: quantity },
      },
      {
        $inc: { available: -quantity, reserved: -quantity },
        $set: { lastUpdated: new Date() },
      },
      { new: true, session }
    );

    if (!updatedStock) {
      throw new Error(`Insufficient stock or reservation to confirm deduction for variant ${variantId}`);
    }

    // Keep ProductModel variant stock synchronized with authoritative StockLevelModel
    await ProductModel.findOneAndUpdate(
      { _id: productObjectId, 'variants._id': variantObjectId },
      { $set: { 'variants.$.stock': updatedStock.available } },
      { session }
    );

    await InventoryMovementModel.create([{
      productId: productObjectId,
      variantId: variantObjectId,
      type: 'out',
      quantity,
      reason,
      referenceType: 'order',
      referenceId: orderObjectId,
      performedBy,
    }], { session });
  };

  if (externalSession) {
    await run(externalSession);
    return;
  }

  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      await run(session);
    });
  } finally {
    await session.endSession();
  }
}

export async function adjustStock(params: AdjustStockParams): Promise<void> {
  if (!Number.isFinite(params.quantity) || params.quantity <= 0) {
    throw new Error('Adjustment quantity must be positive');
  }

  const productObjectId = new Types.ObjectId(params.productId);
  const variantObjectId = new Types.ObjectId(params.variantId);
  const absQty = Math.abs(params.quantity);
  const isDeduction = params.type === 'out' || params.type === 'waste';
  const delta = isDeduction ? -absQty : absQty;

  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      // Prevent duplicate adjustment movements when a referenceId is provided
      if (params.referenceType && params.referenceId) {
        const refObjectId = new Types.ObjectId(params.referenceId);
        const existing = await InventoryMovementModel.findOne({
          productId: productObjectId,
          variantId: variantObjectId,
          type: params.type,
          referenceType: params.referenceType,
          referenceId: refObjectId,
          reason: params.reason,
        }).session(session).lean();

        if (existing) {
          return;
        }
      }

      const filter: Record<string, unknown> = {
        productId: productObjectId,
        variantId: variantObjectId,
      };
      if (isDeduction) {
        filter.$expr = { $gte: [{ $subtract: ['$available', '$reserved'] }, absQty] };
      }

      const updatedStock = await StockLevelModel.findOneAndUpdate(
        filter,
        {
          $inc: { available: delta, total: delta },
          $set: { lastUpdated: new Date() },
        },
        { upsert: !isDeduction, new: true, session }
      );

      if (!updatedStock) {
        throw new Error(`Insufficient unreserved stock to adjust variant ${params.variantId}`);
      }

      // Sync authoritative StockLevelModel available stock back to legacy ProductModel.variants[].stock
      await ProductModel.findOneAndUpdate(
        { _id: productObjectId, 'variants._id': variantObjectId },
        { $set: { 'variants.$.stock': updatedStock.available } },
        { session }
      );

      await InventoryMovementModel.create([{
        productId: productObjectId,
        variantId: variantObjectId,
        type: params.type,
        quantity: absQty,
        reason: params.reason,
        referenceType: params.referenceType,
        referenceId: params.referenceId ? new Types.ObjectId(params.referenceId) : undefined,
        performedBy: params.performedBy,
        batchNumber: params.batchNumber,
        expiryDate: params.expiryDate,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
}

export async function initializeStockLevel(productId: string, variantId: string, initialStock: number): Promise<void> {
  await StockLevelModel.findOneAndUpdate(
    { productId: new Types.ObjectId(productId), variantId: new Types.ObjectId(variantId) },
    {
      $setOnInsert: {
        productId: new Types.ObjectId(productId),
        variantId: new Types.ObjectId(variantId),
        available: initialStock,
        reserved: 0,
        total: initialStock,
        lastUpdated: new Date(),
      },
    },
    { upsert: true, new: true }
  );
}

export async function getStockLevel(productId: string, variantId: string) {
  return StockLevelModel.findOne({
    productId: new Types.ObjectId(productId),
    variantId: new Types.ObjectId(variantId),
  }).lean();
}

export async function getLowStockVariants(threshold: number = 10) {
  return StockLevelModel.find({
    $expr: { $lte: ['$available', threshold] },
  }).populate('productId').lean();
}

export async function getStockMovements(
  productId: string,
  variantId: string,
  limit: number = 50
) {
  return InventoryMovementModel.find({
    productId: new Types.ObjectId(productId),
    variantId: new Types.ObjectId(variantId),
  })
    .sort({ performedAt: -1 })
    .limit(limit)
    .lean();
}