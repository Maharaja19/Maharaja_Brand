import mongoose, { Document, Schema, Types } from 'mongoose';
import { Notification } from '@maharaja-brands/shared';

export interface INotification extends Document {
  userId: Types.ObjectId;
  type: 'order' | 'payment' | 'delivery' | 'promo' | 'system';
  title: { ta: string; en: string };
  message: { ta: string; en: string };
  data?: Record<string, unknown>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true, enum: ['order', 'payment', 'delivery', 'promo', 'system'] },
  title: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  message: {
    ta: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  data: { type: Schema.Types.Mixed },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false },
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ type: 1 });

NotificationSchema.virtual('id').get(function (this: INotification) {
  return this._id.toHexString();
});

export const NotificationModel = mongoose.model<INotification>('Notification', NotificationSchema);