import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getPublicSettings,
  getAdminSettings,
  updateSettings,
  updateDeliverySettings,
  updatePickupSettings,
  toggleMaintenanceMode,
} from '../controllers/settings';
import { authenticateAdmin, requirePermission } from '../middleware/auth';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

// Public route
router.get('/public', asyncHandler(getPublicSettings));

// Admin routes
router.get('/', authenticateAdmin, requirePermission('settings:read'), asyncHandler(getAdminSettings));
router.put('/', authenticateAdmin, requirePermission('settings:write'), asyncHandler(updateSettings));
router.put('/delivery', authenticateAdmin, requirePermission('settings:write'), asyncHandler(updateDeliverySettings));
router.put('/pickup', authenticateAdmin, requirePermission('settings:write'), asyncHandler(updatePickupSettings));
router.post('/maintenance', authenticateAdmin, requirePermission('settings:write'), body('enabled').isBoolean(), body('message').optional().isObject(), validateRequest, asyncHandler(toggleMaintenanceMode));

export default router;