import { Types } from 'mongoose';
import { StockLevelModel, InventoryMovementModel } from '../models';
import { ProductVariant } from '@maharaja-brands/shared';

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

export async function reserveStock(params: ReserveStockParams): Promise<boolean> {
  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      const stockLevel = await StockLevelModel.findOneAndUpdate(
        { variantId: new Types.ObjectId(params.variantId), available: { $gte: params.quantity } },
        {
          $inc: { reserved: params.quantity },
          $set: { lastUpdated: new Date() },
        },
        { new: true, session }
      );

      if (!stockLevel) {
        throw new Error(`Insufficient stock for variant ${params.variantId}`);
      }

      await InventoryMovementModel.create([{
        productId: new Types.ObjectId(params.productId),
        variantId: new Types.ObjectId(params.variantId),
        type: 'out',
        quantity: params.quantity,
        reason: `Reserved for order ${params.orderId}`,
        referenceType: 'order',
        referenceId: new Types.ObjectId(params.orderId),
        performedBy: params.performedBy,
      }], { session });
    });

    return true;
  } finally {
    await session.endSession();
  }
}

export async function releaseStock(params: ReleaseStockParams): Promise<void> {
  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      await StockLevelModel.findOneAndUpdate(
        { variantId: new Types.ObjectId(params.variantId), reserved: { $gte: params.quantity } },
        {
          $inc: { reserved: -params.quantity },
          $set: { lastUpdated: new Date() },
        },
        { session }
      );

      await InventoryMovementModel.create([{
        productId: new Types.ObjectId(params.productId),
        variantId: new Types.ObjectId(params.variantId),
        type: 'return',
        quantity: params.quantity,
        reason: `Released from order ${params.orderId}`,
        referenceType: 'order',
        referenceId: new Types.ObjectId(params.orderId),
        performedBy: params.performedBy,
      }], { session });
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
  performedBy: string
): Promise<void> {
  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      await StockLevelModel.findOneAndUpdate(
        { variantId: new Types.ObjectId(variantId), available: { $gte: quantity }, reserved: { $gte: quantity } },
        {
          $inc: { available: -quantity, reserved: -quantity },
          $set: { lastUpdated: new Date() },
        },
        { session }
      );

      await InventoryMovementModel.create([{
        productId: new Types.ObjectId(productId),
        variantId: new Types.ObjectId(variantId),
        type: 'out',
        quantity,
        reason: `Order ${orderId} confirmed`,
        referenceType: 'order',
        referenceId: new Types.ObjectId(orderId),
        performedBy,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
}

export async function adjustStock(params: AdjustStockParams): Promise<void> {
  const session = await StockLevelModel.db?.startSession();
  if (!session) throw new Error('Database session not available');

  try {
    await session.withTransaction(async () => {
      const update: Record<string, unknown> = {
        $inc: { available: params.quantity },
        $set: { lastUpdated: new Date() },
      };

      if (params.type === 'out' || params.type === 'waste') {
        update.$inc = { available: -Math.abs(params.quantity) };
      }

      await StockLevelModel.findOneAndUpdate(
        { variantId: new Types.ObjectId(params.variantId) },
        update,
        { upsert: true, new: true, session }
      );

      await InventoryMovementModel.create([{
        productId: new Types.ObjectId(params.productId),
        variantId: new Types.ObjectId(params.variantId),
        type: params.type,
        quantity: Math.abs(params.quantity),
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