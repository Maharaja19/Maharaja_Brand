import mongoose, { Document, Schema } from 'mongoose';

export interface IWebhookEvent extends Document {
  provider: 'razorpay';
  eventId: string;
  eventType: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  orderId?: string;
  status: 'processing' | 'processed' | 'ignored' | 'failed';
  note?: string;
  processedAt: Date;
}

const WebhookEventSchema = new Schema<IWebhookEvent>({
  provider: { type: String, required: true, enum: ['razorpay'] },
  eventId: { type: String, required: true, trim: true },
  eventType: { type: String, required: true, trim: true },
  razorpayOrderId: { type: String, trim: true },
  razorpayPaymentId: { type: String, trim: true },
  orderId: { type: String, trim: true },
  status: { type: String, required: true, enum: ['processing', 'processed', 'ignored', 'failed'], default: 'processing' },
  note: { type: String, trim: true },
  processedAt: { type: Date, required: true, default: Date.now },
}, {
  timestamps: false,
});

WebhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

export const WebhookEventModel = mongoose.model<IWebhookEvent>('WebhookEvent', WebhookEventSchema);
