import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
import { AuditLogModel } from '../models/AuditLog';
import { authenticateAdmin, requireOwner } from '../middleware/auth';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

// Audit logs are strictly read-only and owner-only (Father / super-admin) per SRS §10 & NFR-SEC-008.
// No POST/PUT/PATCH/DELETE routes are exposed.
router.get('/', authenticateAdmin, requireOwner, asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '50'), 10) || 50));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (typeof req.query.action === 'string' && req.query.action.trim()) {
    filter.action = req.query.action.trim();
  }
  if (typeof req.query.resourceType === 'string' && req.query.resourceType.trim()) {
    filter.resourceType = req.query.resourceType.trim();
  }
  if (typeof req.query.resourceId === 'string' && req.query.resourceId.trim()) {
    filter.resourceId = req.query.resourceId.trim();
  }
  if (typeof req.query.actorId === 'string' && req.query.actorId.trim()) {
    filter.actorId = req.query.actorId.trim();
  }

  const [logs, total] = await Promise.all([
    AuditLogModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLogModel.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: logs,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}));

export default router;
