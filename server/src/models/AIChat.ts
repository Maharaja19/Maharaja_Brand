import mongoose, { Document, Schema, Types } from 'mongoose';
import { AIChatMessage, AIChatSession, Language } from '@maharaja-brands/shared';

export interface IAIChatMessage extends Document {
  sessionId: Types.ObjectId;
  userId?: Types.ObjectId;
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  metadata?: {
    productIds?: Types.ObjectId[];
    intent?: string;
    action?: string;
  };
  createdAt: Date;
}

export interface IAIChatSession extends Document {
  userId?: Types.ObjectId;
  language: Language;
  messages: IAIChatMessage[];
  context?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const AIChatMessageSchema = new Schema<IAIChatMessage>({
  sessionId: { type: Schema.Types.ObjectId, ref: 'AIChatSession', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  role: { type: String, required: true, enum: ['user', 'assistant'] },
  content: { type: String, required: true, trim: true },
  language: { type: String, required: true, enum: ['ta', 'en'] },
  metadata: {
    productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    intent: { type: String, trim: true },
    action: { type: String, trim: true },
  },
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false },
  _id: true,
});

AIChatMessageSchema.index({ sessionId: 1, createdAt: 1 });
AIChatMessageSchema.index({ userId: 1, createdAt: -1 });

const AIChatSessionSchema = new Schema<IAIChatSession>({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  language: { type: String, required: true, enum: ['ta', 'en'], default: 'ta' },
  messages: { type: [AIChatMessageSchema], default: [] },
  context: { type: Schema.Types.Mixed },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

AIChatSessionSchema.index({ userId: 1, updatedAt: -1 });
AIChatSessionSchema.index({ updatedAt: -1 });

AIChatSessionSchema.virtual('id').get(function (this: IAIChatSession) {
  return this._id.toHexString();
});

export const AIChatMessageModel = mongoose.model<IAIChatMessage>('AIChatMessage', AIChatMessageSchema);
export const AIChatSessionModel = mongoose.model<IAIChatSession>('AIChatSession', AIChatSessionSchema);