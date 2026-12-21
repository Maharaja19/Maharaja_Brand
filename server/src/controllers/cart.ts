import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { CartModel, ProductModel, CartItemData } from '../models';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { validatePackagingBreakdown, MeasurementUnit, PackagingOptionConfig } from '../utils/packaging';

interface CartItemWithProduct extends CartItemData {
  productName?: { ta: string; en: string };
  variantSize?: string;
  variantSku?: string;
  unitPrice?: { amount: number; currency: 'INR' };
  image?: string;
  availableStock?: number;
}

interface LeanCart {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  items: CartItemData[];
  createdAt: Date;
  updatedAt: Date;
}

interface LeanProduct {
  _id: Types.ObjectId;
  name: { ta: string; en: string };
  images: Array<{ url: string }>;
  stockUnit?: MeasurementUnit;
  packagingOptions?: PackagingOptionConfig[];
  variants: Array<{
    _id: Types.ObjectId;
    size: string;
    sku: string;
    stock: number;
    isActive: boolean;
    price: { regular: { amount: number; currency: 'INR' }; sale?: { amount: number; currency: 'INR' } };
  }>;
  isActive: boolean;
}

function findVariant(product: LeanProduct, variantId: string) {
  return product.variants.find(v => v._id.toString() === variantId);
}

export async function getCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  let cart = await CartModel.findOne({ userId: new Types.ObjectId(req.user.id) })
    .populate({
      path: 'items.productId',
      select: 'name images variants isActive',
    })
    .lean() as LeanCart | null;

  if (!cart) {
    cart = {
      _id: new Types.ObjectId(),
      userId: new Types.ObjectId(req.user.id),
      items: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  const validItems: CartItemWithProduct[] = [];
  if (cart.items.length > 0) {
    for (const item of cart.items) {
      const product = item.productId as unknown as LeanProduct;
      if (!product || !product.isActive) continue;

      const variant = findVariant(product, item.variantId.toString());
      if (!variant || !variant.isActive || variant.stock < item.quantity) continue;

      validItems.push({
        ...item,
        productName: product.name,
        variantSize: variant.size,
        variantSku: variant.sku,
        unitPrice: variant.price.sale ?? variant.price.regular,
        image: product.images?.[0]?.url,
        availableStock: variant.stock,
      });
    }
  }

  const subtotal = validItems.reduce((sum, item) => sum + (item.unitPrice?.amount || 0) * item.quantity, 0);

  res.json({
    success: true,
    data: {
      ...cart,
      items: validItems,
      subtotal: { amount: subtotal, currency: 'INR' },
      itemCount: validItems.reduce((sum, item) => sum + item.quantity, 0),
    },
  });
}

export async function addToCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { productId, variantId, quantity = 1, packaging } = req.body;

  if (!Types.ObjectId.isValid(productId) || !Types.ObjectId.isValid(variantId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product or variant ID');
  }

  const product = await ProductModel.findById(productId).lean() as LeanProduct | null;
  if (!product || !product.isActive) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found or inactive');
  }

  const variant = findVariant(product, variantId);
  if (!variant || !variant.isActive) {
    throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found or inactive');
  }

  let validatedPackaging: CartItemData['packaging'];
  if (packaging) {
    const result = validatePackagingBreakdown({
      requestedTotalValue: packaging.requestedTotalValue,
      requestedUnit: packaging.requestedUnit,
      stockUnit: product.stockUnit || 'kg',
      allowedOptions: product.packagingOptions || [],
      breakdown: packaging.breakdown,
    });
    if (variant.stock < result.stockQuantityToConsume) {
      throw new AppError(400, 'OUT_OF_STOCK', `Only ${variant.stock} ${result.stockUnit} available`);
    }
    validatedPackaging = {
      requestedTotalValue: result.requestedTotalValue,
      requestedUnit: result.requestedUnit,
      totalPacketCount: result.totalPacketCount,
      stockUnit: result.stockUnit,
      stockQuantityToConsume: result.stockQuantityToConsume,
      breakdown: result.breakdown.map(b => ({ size: b.size, packetCount: b.packetCount })),
    };
  } else if (variant.stock < quantity) {
    throw new AppError(400, 'OUT_OF_STOCK', `Only ${variant.stock} items available`);
  }

  let cart = await CartModel.findOne({ userId: new Types.ObjectId(req.user.id) });

  if (!cart) {
    cart = await CartModel.create({
      userId: new Types.ObjectId(req.user.id),
      items: [],
    });
  }

  const existingItemIndex = cart.items.findIndex(
    item => item.productId.toString() === productId && item.variantId.toString() === variantId
  );

  if (existingItemIndex >= 0) {
    const newQuantity = cart.items[existingItemIndex].quantity + quantity;
    if (newQuantity > variant.stock) {
      throw new AppError(400, 'OUT_OF_STOCK', `Only ${variant.stock} items available`);
    }
    cart.items[existingItemIndex].quantity = newQuantity;
  } else {
    cart.items.push({
      _id: new Types.ObjectId(),
      productId: new Types.ObjectId(productId),
      variantId: new Types.ObjectId(variantId),
      quantity,
      ...(validatedPackaging && { packaging: validatedPackaging }),
      addedAt: new Date(),
    });
  }

  await cart.save();

  res.json({
    success: true,
    data: { message: 'Added to cart', itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0) },
  });
}

export async function updateCartItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { itemId } = req.params;
  const { quantity } = req.body;

  if (!Types.ObjectId.isValid(itemId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid item ID');
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new AppError(400, 'INVALID_QUANTITY', 'Quantity must be a positive integer');
  }

  const cart = await CartModel.findOne({ userId: new Types.ObjectId(req.user.id) });
  if (!cart) {
    throw new AppError(404, 'CART_NOT_FOUND', 'Cart not found');
  }

  const itemIndex = cart.items.findIndex(item => item._id?.toString() === itemId);
  if (itemIndex === -1) {
    throw new AppError(404, 'ITEM_NOT_FOUND', 'Item not found in cart');
  }

  const item = cart.items[itemIndex];
  const product = await ProductModel.findById(item.productId).lean() as LeanProduct | null;
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  const variant = findVariant(product, item.variantId.toString());
  if (!variant || !variant.isActive) {
    throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found or inactive');
  }

  if (quantity === 0) {
    cart.items.splice(itemIndex, 1);
  } else if (quantity > variant.stock) {
    throw new AppError(400, 'OUT_OF_STOCK', `Only ${variant.stock} items available`);
  } else {
    cart.items[itemIndex].quantity = quantity;
  }

  await cart.save();

  res.json({
    success: true,
    data: { message: quantity === 0 ? 'Item removed from cart' : 'Cart updated' },
  });
}

export async function removeFromCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { itemId } = req.params;

  if (!Types.ObjectId.isValid(itemId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid item ID');
  }

  const cart = await CartModel.findOneAndUpdate(
    { userId: new Types.ObjectId(req.user.id) },
    { $pull: { items: { _id: itemId } } },
    { new: true }
  );

  if (!cart) {
    throw new AppError(404, 'CART_NOT_FOUND', 'Cart not found');
  }

  res.json({
    success: true,
    data: { message: 'Item removed from cart' },
  });
}

export async function clearCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  await CartModel.findOneAndUpdate(
    { userId: new Types.ObjectId(req.user.id) },
    { $set: { items: [] } }
  );

  res.json({
    success: true,
    data: { message: 'Cart cleared' },
  });
}