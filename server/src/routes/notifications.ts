import { Router } from 'express';
import { body, param } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification,
  broadcastNotification,
} from '../controllers/notifications';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

// User routes
router.use(authenticateUser);

router.get('/', getNotifications);
router.put('/:id/read', param('id').isMongoId(), validateRequest, markAsRead);
router.put('/read-all', markAllAsRead);
router.delete('/:id', param('id').isMongoId(), validateRequest, deleteNotification);

// Admin routes
router.post('/admin/create', authenticateAdmin, requirePermission('users:write'), body('userId').isMongoId(), body('type').isIn(['order', 'payment', 'delivery', 'promo', 'system']), body('title').isObject(), body('message').isObject(), body('data').optional().isObject(), validateRequest, createNotification);
router.post('/admin/broadcast', authenticateAdmin, requirePermission('users:write'), body('type').isIn(['order', 'payment', 'delivery', 'promo', 'system']), body('title').isObject(), body('message').isObject(), body('data').optional().isObject(), body('userIds').optional().isArray(), validateRequest, broadcastNotification);

export default router;