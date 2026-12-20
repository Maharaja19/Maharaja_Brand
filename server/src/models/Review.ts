import mongoose, { Document, Schema, Types } from 'mongoose';
import { Review } from '@maharaja-brands/shared';

export interface IReview extends Document {
  productId: Types.ObjectId;
  userId: Types.ObjectId;
  userName: string;
  rating: number;
  title: { ta: string; en: string };
  comment: { ta: string; en: string };
  images: string[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  comment: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  images: [{ type: String, trim: true }],
  isVerifiedPurchase: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

ReviewSchema.index({ productId: 1, createdAt: -1 });
ReviewSchema.index({ userId: 1 });
ReviewSchema.index({ isApproved: 1 });
ReviewSchema.index({ rating: 1 });

ReviewSchema.virtual('id').get(function (this: IReview) {
  return this._id.toHexString();
});

export const ReviewModel = mongoose.model<IReview>('Review', ReviewSchema);