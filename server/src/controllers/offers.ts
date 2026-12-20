import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { OfferModel, CouponModel } from '../models';
import { offerSchema, couponSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getOffers(req: Request, res: Response): Promise<void> {
  const now = new Date();
  const offers = await OfferModel.find({
    isActive: true,
    startDate: { $lte: now },
    endDate: { $gte: now },
  })
    .populate('applicableProducts', 'name images variants')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: offers });
}

export async function getAdminOffers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [offers, total] = await Promise.all([
    OfferModel.find()
      .populate('applicableProducts', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    OfferModel.countDocuments(),
  ]);

  res.json({
    success: true,
    data: offers,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function createOffer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = offerSchema.parse(req.body);

  const offer = await OfferModel.create(data);

  res.status(201).json({ success: true, data: offer });
}

export async function updateOffer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid offer ID');
  }

  const data = offerSchema.partial().parse(req.body);

  const offer = await OfferModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean();

  if (!offer) {
    throw new AppError(404, 'OFFER_NOT_FOUND', 'Offer not found');
  }

  res.json({ success: true, data: offer });
}

export async function deleteOffer(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid offer ID');
  }

  const offer = await OfferModel.findByIdAndDelete(id);
  if (!offer) {
    throw new AppError(404, 'OFFER_NOT_FOUND', 'Offer not found');
  }

  res.json({ success: true, data: { message: 'Offer deleted' } });
}

export async function getCoupons(req: AuthenticatedRequest, res: Response): Promise<void> {
  const now = new Date();
  const coupons = await CouponModel.find({
    isActive: true,
    startDate: { $lte: now },
    endDate: { $gte: now },
  })
    .populate('applicableProducts', 'name images variants')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: coupons });
}

export async function getAdminCoupons(req: AuthenticatedRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [coupons, total] = await Promise.all([
    CouponModel.find()
      .populate('applicableProducts', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CouponModel.countDocuments(),
  ]);

  res.json({
    success: true,
    data: coupons,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function validateCoupon(req: Request, res: Response): Promise<void> {
  const { code, cartTotal, productIds } = req.body;

  if (!code) {
    throw new AppError(400, 'MISSING_CODE', 'Coupon code is required');
  }

  const coupon = await CouponModel.findOne({
    code: code.toUpperCase(),
    isActive: true,
    startDate: { $lte: new Date() },
    endDate: { $gte: new Date() },
  }).lean();

  if (!coupon) {
    throw new AppError(404, 'COUPON_NOT_FOUND', 'Invalid or expired coupon');
  }

  if (coupon.usageCount >= coupon.usageLimit) {
    throw new AppError(400, 'COUPON_EXHAUSTED', 'Coupon usage limit reached');
  }

  // Check minimum order amount
  if (coupon.minOrderAmount && cartTotal < coupon.minOrderAmount.amount) {
    throw new AppError(400, 'MINIMUM_ORDER_NOT_MET', `Minimum order amount of ₹${coupon.minOrderAmount.amount} required`);
  }

  // Check applicable products/categories
  if (coupon.applicableProducts.length > 0 && productIds) {
    const applicableProductIds = coupon.applicableProducts.map((p: Types.ObjectId) => p.toHexString());
    const hasApplicable = productIds.some((id: string) => applicableProductIds.includes(id));
    if (!hasApplicable) {
      throw new AppError(400, 'COUPON_NOT_APPLICABLE', 'Coupon not applicable to items in cart');
    }
  }

  let discount = 0;
  if (coupon.type === 'percentage') {
    discount = Math.round((cartTotal * coupon.value) / 100);
  } else {
    discount = coupon.value;
  }

  if (coupon.maxDiscount && discount > coupon.maxDiscount.amount) {
    discount = coupon.maxDiscount.amount;
  }

  res.json({
    success: true,
    data: {
      coupon: {
        id: coupon.id,
        code: coupon.code,
        name: coupon.name,
        type: coupon.type,
        value: coupon.value,
      },
      discount: { amount: discount, currency: 'INR' },
    },
  });
}

export async function createCoupon(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = couponSchema.parse(req.body);

  const coupon = await CouponModel.create(data);

  res.status(201).json({ success: true, data: coupon });
}

export async function updateCoupon(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid coupon ID');
  }

  const data = couponSchema.partial().parse(req.body);

  const coupon = await CouponModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean();

  if (!coupon) {
    throw new AppError(404, 'COUPON_NOT_FOUND', 'Coupon not found');
  }

  res.json({ success: true, data: coupon });
}

export async function deleteCoupon(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid coupon ID');
  }

  const coupon = await CouponModel.findByIdAndDelete(id);
  if (!coupon) {
    throw new AppError(404, 'COUPON_NOT_FOUND', 'Coupon not found');
  }

  res.json({ success: true, data: { message: 'Coupon deleted' } });
}