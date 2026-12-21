import mongoose, { Document, Schema } from 'mongoose';

export type AuditActorRole = 'customer' | 'admin' | 'system' | 'webhook';

export interface IAuditLog extends Document {
  actorId?: string;
  actorRole: AuditActorRole;
  actorName?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>({
  actorId: { type: String, trim: true },
  actorRole: { type: String, required: true, enum: ['customer', 'admin', 'system', 'webhook'] },
  actorName: { type: String, trim: true },
  action: { type: String, required: true, trim: true },
  resourceType: { type: String, required: true, trim: true },
  resourceId: { type: String, trim: true },
  metadata: { type: Schema.Types.Mixed },
  ip: { type: String, trim: true },
  userAgent: { type: String, trim: true },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ resourceType: 1, resourceId: 1, createdAt: -1 });
AuditLogSchema.index({ actorId: 1, createdAt: -1 });

// Application-layer append-only guards (true DB-level immutability still requires
// restricted MongoDB collection/role permissions in production).
const rejectMutation = function () {
  throw new Error('AuditLog records are append-only and cannot be modified or deleted');
};
AuditLogSchema.pre('updateOne', rejectMutation);
AuditLogSchema.pre('updateMany', rejectMutation);
AuditLogSchema.pre('findOneAndUpdate', rejectMutation);
AuditLogSchema.pre('deleteOne', { document: true, query: true }, rejectMutation);
AuditLogSchema.pre('deleteMany', rejectMutation);
AuditLogSchema.pre('findOneAndDelete', rejectMutation);

export const AuditLogModel = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
