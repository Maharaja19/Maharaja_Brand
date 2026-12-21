import { Request } from 'express';
import { AuditLogModel, AuditActorRole } from '../models/AuditLog';

const SENSITIVE_KEY_PATTERN = /^(password|passwordhash|newpassword|otp|otphash|token|accesstoken|refreshtoken|jwt|secret|keysecret|webhooksecret|apikey|apisecret|signature|authorization|cookie|card|cardnumber|cvv|pan)$/i;

/**
 * Recursively strips sensitive fields so passwords, OTPs, JWTs, payment secrets,
 * signatures, and card details are never persisted in audit records (SRS §10).
 */
export function sanitizeAuditMetadata(value: unknown, depth = 0): unknown {
  if (depth > 5 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map(item => sanitizeAuditMetadata(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        continue;
      }
      out[k] = sanitizeAuditMetadata(v, depth + 1);
    }
    return out;
  }
  return value;
}

export interface RecordAuditParams {
  actorId?: string;
  actorRole: AuditActorRole;
  actorName?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  req?: Request;
}

/**
 * Writes an immutable audit log entry.
 * Failures are logged safely and never allowed to break critical financial or order operations.
 */
export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  try {
    const sanitized = params.metadata
      ? (sanitizeAuditMetadata(params.metadata) as Record<string, unknown>)
      : undefined;

    await AuditLogModel.create({
      actorId: params.actorId,
      actorRole: params.actorRole,
      actorName: params.actorName,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      metadata: sanitized,
      ip: params.req?.ip,
      userAgent: typeof params.req?.headers['user-agent'] === 'string'
        ? params.req.headers['user-agent'].slice(0, 256)
        : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown audit logging error';
    console.error('[AUDIT_LOG_ERROR]', { action: params.action, resourceType: params.resourceType, message });
  }
}
