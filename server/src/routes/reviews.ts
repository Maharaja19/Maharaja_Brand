import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  getAdminReviews,
  approveReview,
  rejectReview,
} from '../controllers/reviews';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

// Public routes
router.get('/product/:productId', param('productId').isMongoId(), query('page').optional().isInt({ min: 1 }), query('limit').optional().isInt({ min: 1, max: 50 }), validateRequest, getProductReviews);

// User routes
router.post('/', authenticateUser, body('productId').isMongoId(), body('orderId').optional().isMongoId(), body('rating').isInt({ min: 1, max: 5 }), body('title').isObject(), body('comment').isObject(), body('images').optional().isArray(), validateRequest, createReview);
router.put('/:id', authenticateUser, param('id').isMongoId(), body('rating').optional().isInt({ min: 1, max: 5 }), body('title').optional().isObject(), body('comment').optional().isObject(), body('images').optional().isArray(), validateRequest, updateReview);
router.delete('/:id', authenticateUser, param('id').isMongoId(), validateRequest, deleteReview);

// Admin routes
router.get('/admin', authenticateAdmin, requirePermission('products:read'), query('page').optional().isInt({ min: 1 }), query('limit').optional().isInt({ min: 1, max: 50 }), query('isApproved').optional().isBoolean(), validateRequest, getAdminReviews);
router.patch('/admin/:id/approve', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, approveReview);
router.patch('/admin/:id/reject', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, rejectReview);

export default router;