import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { ReviewModel, OrderModel } from '../models';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getProductReviews(req: Request, res: Response): Promise<void> {
  const { productId } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  if (!Types.ObjectId.isValid(productId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  const [reviews, total, avgRating] = await Promise.all([
    ReviewModel.find({ productId: new Types.ObjectId(productId), isApproved: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ReviewModel.countDocuments({ productId: new Types.ObjectId(productId), isApproved: true }),
    ReviewModel.aggregate([
      { $match: { productId: new Types.ObjectId(productId), isApproved: true } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    data: reviews,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      averageRating: avgRating[0]?.avgRating || 0,
      reviewCount: avgRating[0]?.count || 0,
    },
  });
}

export async function createReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { productId, orderId, rating, title, comment, images } = req.body;

  if (!productId || !rating || !title || !comment) {
    throw new AppError(400, 'MISSING_FIELDS', 'All fields are required');
  }

  if (!Types.ObjectId.isValid(productId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid product ID');
  }

  if (rating < 1 || rating > 5) {
    throw new AppError(400, 'INVALID_RATING', 'Rating must be between 1 and 5');
  }

  // Verify purchase if orderId provided
  let isVerifiedPurchase = false;
  if (orderId && Types.ObjectId.isValid(orderId)) {
    const order = await OrderModel.findOne({
      _id: orderId,
      userId: new Types.ObjectId(req.user.id),
      status: { $in: ['delivered', 'completed'] },
      'items.productId': new Types.ObjectId(productId),
    }).lean();
    isVerifiedPurchase = !!order;
  }

  const review = await ReviewModel.create({
    productId: new Types.ObjectId(productId),
    userId: new Types.ObjectId(req.user.id),
    userName: req.user.name || 'Customer',
    rating,
    title,
    comment,
    images: images || [],
    isVerifiedPurchase,
    isApproved: true, // Auto-approve for now
  });

  res.status(201).json({ success: true, data: review });
}

export async function updateReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;
  const { rating, title, comment, images } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid review ID');
  }

  const review = await ReviewModel.findOne({ _id: id, userId: new Types.ObjectId(req.user.id) });
  if (!review) {
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  }

  if (rating) {
    if (rating < 1 || rating > 5) {
      throw new AppError(400, 'INVALID_RATING', 'Rating must be between 1 and 5');
    }
    review.rating = rating;
  }
  if (title) review.title = title;
  if (comment) review.comment = comment;
  if (images) review.images = images;

  await review.save();

  res.json({ success: true, data: review });
}

export async function deleteReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid review ID');
  }

  const review = await ReviewModel.findOneAndDelete({
    _id: id,
    userId: new Types.ObjectId(req.user.id),
  });

  if (!review) {
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  }

  res.json({ success: true, data: { message: 'Review deleted' } });
}

// Admin review management
export async function getAdminReviews(req: AuthenticatedRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const isApproved = req.query.isApproved === 'true' ? true : req.query.isApproved === 'false' ? false : undefined;
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};
  if (isApproved !== undefined) query.isApproved = isApproved;

  const [reviews, total] = await Promise.all([
    ReviewModel.find(query)
      .populate('productId', 'name images')
      .populate('userId', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ReviewModel.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: reviews,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function approveReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid review ID');
  }

  const review = await ReviewModel.findByIdAndUpdate(
    id,
    { $set: { isApproved: true } },
    { new: true }
  ).lean();

  if (!review) {
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  }

  res.json({ success: true, data: review });
}

export async function rejectReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid review ID');
  }

  const review = await ReviewModel.findByIdAndUpdate(
    id,
    { $set: { isApproved: false } },
    { new: true }
  ).lean();

  if (!review) {
    throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
  }

  res.json({ success: true, data: review });
}