import { Router } from 'express';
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

const router = Router();

// Public route
router.get('/public', getPublicSettings);

// Admin routes
router.get('/', authenticateAdmin, requirePermission('settings:read'), getAdminSettings);
router.put('/', authenticateAdmin, requirePermission('settings:write'), updateSettings);
router.put('/delivery', authenticateAdmin, requirePermission('settings:write'), updateDeliverySettings);
router.put('/pickup', authenticateAdmin, requirePermission('settings:write'), updatePickupSettings);
router.post('/maintenance', authenticateAdmin, requirePermission('settings:write'), body('enabled').isBoolean(), body('message').optional().isObject(), validateRequest, toggleMaintenanceMode);

export default router;