import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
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
  adminCreateOrder,
  adminUpdateOrderCharges,
  adminAddOrderNote,
  adminRecordPayment,
  adminEditOrderItems,
  requestOrderModification,
  adminResolveModificationRequest,
} from '../controllers/orders';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';
import { paymentRateLimiter } from '../middleware/rateLimit';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

// Admin routes (must be registered before dynamic /:id routes)
router.get('/admin/stats', authenticateAdmin, requirePermission('orders:read'), asyncHandler(adminGetOrderStats));
router.get('/admin', authenticateAdmin, requirePermission('orders:read'), asyncHandler(adminGetOrders));
router.post('/admin', authenticateAdmin, requirePermission('orders:write'), asyncHandler(adminCreateOrder));
router.get('/admin/:id', authenticateAdmin, requirePermission('orders:read'), param('id').isMongoId(), validateRequest, asyncHandler(adminGetOrderDetails));
router.patch('/admin/:id/status', authenticateAdmin, requirePermission('orders:write'), param('id').isMongoId(), body('status').isIn([
  'pending', 'payment_pending', 'payment_verified', 'customer_contacted', 'address_verified',
  'confirmed', 'preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery',
  'delivered', 'completed', 'cancelled', 'refunded', 'failed',
]), body('note').optional().isString(), validateRequest, asyncHandler(adminUpdateOrderStatus));
router.patch('/admin/:id/charges', authenticateAdmin, requirePermission('orders:write'), param('id').isMongoId(), validateRequest, asyncHandler(adminUpdateOrderCharges));
router.patch('/admin/:id/items', authenticateAdmin, requirePermission('orders:write'), param('id').isMongoId(), validateRequest, asyncHandler(adminEditOrderItems));
router.post('/admin/:id/notes', authenticateAdmin, requirePermission('orders:write'), param('id').isMongoId(), validateRequest, asyncHandler(adminAddOrderNote));
router.patch('/admin/:id/modification-requests/:requestId', authenticateAdmin, requirePermission('orders:write'), param('id').isMongoId(), param('requestId').isMongoId(), validateRequest, asyncHandler(adminResolveModificationRequest));
router.post('/admin/:id/payment', authenticateAdmin, requirePermission('orders:verify-payment'), param('id').isMongoId(), validateRequest, asyncHandler(adminRecordPayment));
// Per-action permission enforced inside adminVerifyOrderAction
router.post('/admin/:id/verify', authenticateAdmin, param('id').isMongoId(), body('action').isIn(['verify-payment', 'contact-customer', 'verify-address', 'confirm']), validateRequest, asyncHandler(adminVerifyOrderAction));
router.delete('/admin/:id', authenticateAdmin, requirePermission('orders:cancel'), param('id').isMongoId(), body('reason').notEmpty(), validateRequest, asyncHandler(adminCancelOrder));

// User routes
router.post('/razorpay/create', paymentRateLimiter, authenticateUser, asyncHandler(createRazorpayOrderForCheckout));
router.post('/razorpay/verify', paymentRateLimiter, authenticateUser, asyncHandler(verifyRazorpayPayment));
router.post('/', paymentRateLimiter, authenticateUser, asyncHandler(placeOrder));
router.get('/', authenticateUser, asyncHandler(getMyOrders));
router.get('/:id', authenticateUser, param('id').isMongoId(), validateRequest, asyncHandler(getOrderDetails));
router.post('/:id/modification-request', authenticateUser, param('id').isMongoId(), validateRequest, asyncHandler(requestOrderModification));
router.delete('/:id', authenticateUser, param('id').isMongoId(), body('reason').optional().isString(), validateRequest, asyncHandler(cancelMyOrder));

export default router;