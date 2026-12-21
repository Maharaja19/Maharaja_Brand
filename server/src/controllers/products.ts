import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { ProductModel } from '../models';
import { createProductSchema, updateProductSchema, searchFiltersSchema, validatePackagingSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { initializeStockLevel } from '../services/inventory';
import { validatePackagingBreakdown, MeasurementUnit, PackagingOptionConfig } from '../utils/packaging';
import { isCloudinaryConfigured, uploadImage, deleteImage } from '../services/cloudinary';
import { recordAuditLog } from '../services/audit';

function toPublicProduct(doc: Record<string, unknown>) {
  const { createdBy: _cb, updatedBy: _ub, variants, ...publicFields } = doc;
  const normalizedVariants = Array.isArray(variants)
    ? variants.map((v: Record<string, unknown>) => ({
        ...v,
        id: v._id ? String(v._id) : v.id,
      }))
    : variants;
  return {
    ...publicFields,
    ...(normalizedVariants !== undefined && { variants: normalizedVariants }),
    id: doc._id ? String(doc._id) : doc.id,
  };
}

export async function getProducts(req: Request, res: Response): Promise<void> {
  const filters = searchFiltersSchema.parse(req.query);

  const query: Record<string, unknown> = { isActive: true };

  if (filters.query) {
    query.$text = { $search: filters.query };
  }

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.subCategory) {
    query.subCategory = filters.subCategory;
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query['variants.price.regular.amount'] = {};
    if (filters.minPrice !== undefined) (query['variants.price.regular.amount'] as Record<string, number>).$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) (query['variants.price.regular.amount'] as Record<string, number>).$lte = filters.maxPrice;
  }

  if (filters.inStock) {
    query['variants.stock'] = { $gt: 0 };
  }

  if (filters.tags?.length) {
    query.tags = { $in: filters.tags };
  }

  let sort: Record<string, 1 | -1> = { sortOrder: 1, createdAt: -1 };
  if (filters.sortBy) {
    const order: 1 | -1 = filters.sortOrder === 'desc' ? -1 : 1;
    switch (filters.sortBy) {
      case 'name':
        sort = { 'name.en': order };
        break;
      case 'price':
        sort = { 'variants.price.regular.amount': order };
        break;
      case 'newest':
        sort = { createdAt: order === 1 ? -1 : 1 };
        break;
      case 'popular':
        sort = { createdAt: -1 };
        break;
      case 'rating':
        sort = { createdAt: -1 };
        break;
    }
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    ProductModel.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    ProductModel.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: products.map(p => toPublicProduct(p as unknown as Record<string, unknown>)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getFeaturedProducts(req: Request, res: Response): Promise<void> {
  const limit = parseInt(req.query.limit as string) || 10;

  const products = await ProductModel.find({ isActive: true, isFeatured: true })
    .sort({ sortOrder: 1 })
    .limit(limit)
    .lean();

  res.json({
    success: true,
    data: products.map(p => toPublicProduct(p as unknown as Record<string, unknown>)),
  });
}

export async function getProductById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  const product = await ProductModel.findById(id).lean();

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  res.json({
    success: true,
    data: toPublicProduct(product as unknown as Record<string, unknown>),
  });
}

export async function createProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = createProductSchema.parse(req.body);

  const variants = data.variants.map(v => ({
    ...v,
    sku: v.sku || `MB-${data.category.toUpperCase().slice(0, 3)}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
  }));

  const product = await ProductModel.create({
    ...data,
    variants,
    createdBy: req.admin?.id || 'system',
    updatedBy: req.admin?.id || 'system',
  });

  for (const variant of product.variants) {
    await initializeStockLevel(product.id, variant.id.toString(), variant.stock);
  }

  res.status(201).json({
    success: true,
    data: product,
  });
}

export async function updateProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const data = updateProductSchema.parse(req.body);

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  const product = await ProductModel.findByIdAndUpdate(
    id,
    {
      $set: {
        ...data,
        updatedBy: req.admin?.id || 'system',
      },
    },
    { new: true, runValidators: true }
  ).lean();

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  if (data.variants) {
    for (const variant of product.variants) {
      await initializeStockLevel(String(product._id), String(variant._id), variant.stock);
    }
  }

  res.json({
    success: true,
    data: product,
  });
}

export async function deleteProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  const product = await ProductModel.findByIdAndDelete(id);

  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  res.json({
    success: true,
    data: { message: 'Product deleted successfully' },
  });
}

export async function toggleProductStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  const product = await ProductModel.findById(id);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  product.isActive = !product.isActive;
  product.updatedBy = req.admin?.id || 'system';
  await product.save();

  res.json({
    success: true,
    data: product,
  });
}

export async function getCategories(req: Request, res: Response): Promise<void> {
  const categories = await ProductModel.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  res.json({
    success: true,
    data: categories,
  });
}

export async function validateProductPackaging(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  const payload = validatePackagingSchema.parse(req.body);
  const product = await ProductModel.findById(id).lean();
  if (!product || !product.isActive) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found or inactive');
  }

  const allowedOptions: PackagingOptionConfig[] = (product.packagingOptions && product.packagingOptions.length > 0)
    ? product.packagingOptions
    : product.variants.map(v => ({
        size: v.size,
        weightValue: parseFloat(v.size) || 0,
        unit: v.unit as MeasurementUnit,
        price: v.price.sale ?? v.price.regular,
        isActive: v.isActive,
      }));

  const result = validatePackagingBreakdown({
    requestedTotalValue: payload.requestedTotalValue,
    requestedUnit: payload.requestedUnit,
    stockUnit: (product.stockUnit || 'g') as MeasurementUnit,
    allowedOptions,
    breakdown: payload.breakdown,
  });

  res.json({
    success: true,
    data: result,
  });
}

export async function getImageUploadStatus(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({
    success: true,
    data: {
      provider: 'cloudinary',
      configured: isCloudinaryConfigured(),
    },
  });
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function isValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

export async function uploadProductImage(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  if (!isCloudinaryConfigured()) {
    throw new AppError(503, 'CLOUDINARY_NOT_CONFIGURED', 'Image upload provider is not configured');
  }

  const product = await ProductModel.findById(id);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  let buffer: Buffer;
  let mimeType = '';
  let isPrimary = false;

  if (Buffer.isBuffer(req.body)) {
    buffer = req.body;
    mimeType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    isPrimary = req.query.isPrimary === 'true';
  } else if (req.body && typeof req.body === 'object' && typeof (req.body as { dataUrl?: unknown }).dataUrl === 'string') {
    const rawDataUrl = (req.body as { dataUrl: string; isPrimary?: boolean }).dataUrl;
    isPrimary = Boolean((req.body as { isPrimary?: boolean }).isPrimary);
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(rawDataUrl);
    if (!match) {
      throw new AppError(400, 'INVALID_IMAGE_FORMAT', 'Image must be a valid JPEG, PNG, or WebP base64 data URL');
    }
    mimeType = match[1].toLowerCase();
    buffer = Buffer.from(match[2], 'base64');
  } else {
    throw new AppError(400, 'IMAGE_REQUIRED', 'Image binary body or base64 dataUrl is required');
  }

  if (!ALLOWED_IMAGE_MIME.has(mimeType)) {
    throw new AppError(400, 'INVALID_IMAGE_TYPE', 'Only JPEG, PNG, and WebP images are allowed');
  }
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError(400, 'INVALID_IMAGE_SIZE', 'Image size must be between 1 byte and 5 MB');
  }
  if (!isValidImageMagicBytes(buffer, mimeType)) {
    throw new AppError(400, 'INVALID_IMAGE_CONTENT', 'File contents do not match the declared image type');
  }

  const uploaded = await uploadImage(buffer, {
    folder: `maharaja-brands/products/${id}`,
  });

  if (isPrimary) {
    await ProductModel.updateOne(
      { _id: id },
      { $set: { 'images.$[].isPrimary': false } }
    );
  }
  const updatedProduct = await ProductModel.findByIdAndUpdate(
    id,
    {
      $push: {
        images: {
          url: uploaded.secure_url,
          alt: product.name.en,
          isPrimary: product.images.length === 0 || isPrimary,
          sortOrder: product.images.length,
        },
      },
      $set: { updatedBy: req.admin?.id || 'system' },
    },
    { new: true }
  );

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'product.image.upload',
    resourceType: 'product',
    resourceId: id,
    metadata: { publicId: uploaded.public_id },
    req,
  });

  res.status(201).json({
    success: true,
    data: updatedProduct,
  });
}

export async function deleteProductImage(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const publicId = typeof req.body?.publicId === 'string'
    ? req.body.publicId
    : (typeof req.query.publicId === 'string' ? req.query.publicId : '');

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }
  if (!publicId.trim()) {
    throw new AppError(400, 'PUBLIC_ID_REQUIRED', 'Image publicId is required');
  }
  if (!isCloudinaryConfigured()) {
    throw new AppError(503, 'CLOUDINARY_NOT_CONFIGURED', 'Image upload provider is not configured');
  }

  const product = await ProductModel.findById(id);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  await deleteImage(publicId.trim());
  product.images = product.images.filter(img => !img.url.includes(publicId.trim()));
  product.updatedBy = req.admin?.id || 'system';
  await product.save();

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'product.image.delete',
    resourceType: 'product',
    resourceId: id,
    metadata: { publicId: publicId.trim() },
    req,
  });

  res.json({
    success: true,
    data: product,
  });
}