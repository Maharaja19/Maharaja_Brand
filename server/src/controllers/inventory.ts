import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { StockLevelModel, InventoryMovementModel, ProductModel } from '../models';
import { AppError } from '../middleware/errorHandler';
import { recordAuditLog } from '../services/audit';
import { AuthenticatedRequest } from '../middleware/auth';
import { adjustStock, getStockLevel, getLowStockVariants, getStockMovements, initializeStockLevel } from '../services/inventory';

export async function getStockLevels(req: AuthenticatedRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const lowStock = req.query.lowStock === 'true';
  const outOfStock = req.query.outOfStock === 'true';
  const category = req.query.category as string;
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};

  if (lowStock) {
    query.$expr = { $lte: ['$available', 10] };
  } else if (outOfStock) {
    query.available = 0;
  }

  let productIds: Types.ObjectId[] = [];
  if (category) {
    const products = await ProductModel.find({ category, isActive: true }).select('_id').lean();
    productIds = products.map(p => p._id);
    query.productId = { $in: productIds };
  }

  const [stockLevels, total] = await Promise.all([
    StockLevelModel.find(query)
      .populate({
        path: 'productId',
        select: 'name category images variants',
      })
      .sort({ lastUpdated: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockLevelModel.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: stockLevels,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getStockLevelById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId, variantId } = req.params;

  if (!Types.ObjectId.isValid(productId) || !Types.ObjectId.isValid(variantId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product or variant ID');
  }

  const stockLevel = await getStockLevel(productId, variantId);
  if (!stockLevel) {
    throw new AppError(404, 'STOCK_LEVEL_NOT_FOUND', 'Stock level not found');
  }

  res.json({ success: true, data: stockLevel });
}

export async function getLowStock(req: AuthenticatedRequest, res: Response): Promise<void> {
  const threshold = parseInt(req.query.threshold as string) || 10;
  const lowStockItems = await getLowStockVariants(threshold);
  res.json({ success: true, data: lowStockItems });
}

export async function getStockMovementsByProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId, variantId } = req.params;
  const limit = parseInt(req.query.limit as string) || 50;

  if (!Types.ObjectId.isValid(productId) || !Types.ObjectId.isValid(variantId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product or variant ID');
  }

  const movements = await getStockMovements(productId, variantId, limit);
  res.json({ success: true, data: movements });
}

export async function adjustStockLevel(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId, variantId, quantity, type, reason, referenceType, referenceId, batchNumber, expiryDate } = req.body;

  if (!Types.ObjectId.isValid(productId) || !Types.ObjectId.isValid(variantId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product or variant ID');
  }

  if (!quantity || !type || !reason) {
    throw new AppError(400, 'MISSING_FIELDS', 'Quantity, type, and reason are required');
  }

  await adjustStock({
    productId,
    variantId,
    quantity: Math.abs(quantity),
    type,
    reason,
    performedBy: req.admin!.id,
    referenceType,
    referenceId,
    batchNumber,
    expiryDate: expiryDate ? new Date(expiryDate) : undefined,
  });

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'inventory.adjust',
    resourceType: 'stock_level',
    resourceId: variantId,
    metadata: { productId, variantId, quantity: Math.abs(quantity), type, reason },
    req,
  });

  res.json({ success: true, data: { message: 'Stock adjusted successfully' } });
}

export async function syncStockFromVariants(req: AuthenticatedRequest, res: Response): Promise<void> {
  const products = await ProductModel.find({ isActive: true }).lean();

  let synced = 0;
  for (const product of products) {
    const prodId = String(product._id);
    for (const variant of product.variants) {
      await initializeStockLevel(prodId, String(variant._id), variant.stock);
      synced++;
    }
  }

  res.json({ success: true, data: { message: `Synced ${synced} variants`, synced } });
}