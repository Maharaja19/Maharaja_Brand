import { Router } from 'express';
import { body, param } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getOffers,
  getAdminOffers,
  createOffer,
  updateOffer,
  deleteOffer,
  getCoupons,
  getAdminCoupons,
  validateCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/offers';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

// Public offers
router.get('/', getOffers);
router.get('/coupons', getCoupons);
router.post('/coupons/validate', authenticateUser, body('code').notEmpty(), body('cartTotal').isFloat({ min: 0 }), body('productIds').optional().isArray(), validateRequest, validateCoupon);

// Admin offers
router.get('/admin', authenticateAdmin, requirePermission('products:read'), getAdminOffers);
router.post('/admin', authenticateAdmin, requirePermission('products:write'), createOffer);
router.put('/admin/:id', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, updateOffer);
router.delete('/admin/:id', authenticateAdmin, requirePermission('products:delete'), param('id').isMongoId(), validateRequest, deleteOffer);

// Admin coupons
router.get('/admin/coupons', authenticateAdmin, requirePermission('products:read'), getAdminCoupons);
router.post('/admin/coupons', authenticateAdmin, requirePermission('products:write'), createCoupon);
router.put('/admin/coupons/:id', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, updateCoupon);
router.delete('/admin/coupons/:id', authenticateAdmin, requirePermission('products:delete'), param('id').isMongoId(), validateRequest, deleteCoupon);

export default router;