import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  createRazorpayOrderForCheckout,
  verifyRazorpayPayment,
  placeOrder,
  getMyOrders,
  getOrderDetails,
  cancelMyOrder,
  adminGetOrders,
  adminGetOrderStats,
  adminGetOrderDetails,
  adminUpdateOrderStatus,
  adminVerifyOrderAction,
  adminCancelOrder,
} from '../controllers/orders';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

// User routes
router.post('/razorpay/create', authenticateUser, createRazorpayOrderForCheckout);
router.post('/razorpay/verify', authenticateUser, verifyRazorpayPayment);
router.post('/', authenticateUser, placeOrder);
router.get('/', authenticateUser, getMyOrders);
router.get('/:id', authenticateUser, param('id').isMongoId(), validateRequest, getOrderDetails);
router.delete('/:id', authenticateUser, param('id').isMongoId(), body('reason').optional().isString(), validateRequest, cancelMyOrder);

// Admin routes
router.get('/admin/stats', authenticateAdmin, requirePermission('orders:read'), adminGetOrderStats);
router.get('/admin', authenticateAdmin, requirePermission('orders:read'), adminGetOrders);
router.get('/admin/:id', authenticateAdmin, requirePermission('orders:read'), param('id').isMongoId(), validateRequest, adminGetOrderDetails);
router.patch('/admin/:id/status', authenticateAdmin, requirePermission('orders:write'), param('id').isMongoId(), body('status').isIn([
  'pending', 'payment_pending', 'payment_verified', 'customer_contacted', 'address_verified',
  'confirmed', 'preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery',
  'delivered', 'completed', 'cancelled', 'refunded', 'failed',
]), body('note').optional().isString(), validateRequest, adminUpdateOrderStatus);
router.post('/admin/:id/verify', authenticateAdmin, requirePermission('orders:verify-payment'), param('id').isMongoId(), body('action').isIn(['verify-payment', 'contact-customer', 'verify-address', 'confirm']), validateRequest, adminVerifyOrderAction);
router.delete('/admin/:id', authenticateAdmin, requirePermission('orders:cancel'), param('id').isMongoId(), body('reason').notEmpty(), validateRequest, adminCancelOrder);

export default router;