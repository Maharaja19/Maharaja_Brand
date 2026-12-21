import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import {
  sendOTP,
  verifyOTP,
  adminLogin,
  adminLogout,
  refreshToken,
  logout,
  getCurrentUser,
  updateProfile,
  listAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  createCustomerByStaff,
  listCustomers,
  getCustomerById,
} from '../controllers/auth';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many OTP requests, please try again later' } },
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many verification attempts, please try again later' } },
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many login attempts, please try again later' } },
});

const router = Router();

// Public routes
router.post('/send-otp', otpSendLimiter, asyncHandler(sendOTP));
router.post('/verify-otp', otpVerifyLimiter, asyncHandler(verifyOTP));
router.post('/admin/login', adminLoginLimiter, asyncHandler(adminLogin));
router.post('/admin/logout', authenticateAdmin, asyncHandler(adminLogout));
router.post('/refresh', asyncHandler(refreshToken));

// Protected user routes
router.get('/me', authenticateUser, asyncHandler(getCurrentUser));
router.put('/profile', authenticateUser, asyncHandler(updateProfile));
router.post('/logout', authenticateUser, asyncHandler(logout));

// Protected customer address routes
router.get('/addresses', authenticateUser, asyncHandler(listAddresses));
router.post('/addresses', authenticateUser, asyncHandler(addAddress));
router.put('/addresses/:addressId', authenticateUser, asyncHandler(updateAddress));
router.delete('/addresses/:addressId', authenticateUser, asyncHandler(deleteAddress));
router.put('/addresses/:addressId/default', authenticateUser, asyncHandler(setDefaultAddress));

// Admin staff-assisted customer management routes
router.get('/customers', authenticateAdmin, requirePermission('users:read'), asyncHandler(listCustomers));
router.get('/customers/:id', authenticateAdmin, requirePermission('users:read'), asyncHandler(getCustomerById));
router.post('/customers', authenticateAdmin, requirePermission('users:write'), asyncHandler(createCustomerByStaff));

export default router;
