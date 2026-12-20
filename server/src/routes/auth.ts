import { Router } from 'express';
import { body } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  sendOTP,
  verifyOTP,
  adminLogin,
  refreshToken,
  logout,
  getCurrentUser,
  updateProfile,
} from '../controllers/auth';
import { authenticateUser, authenticateAdmin } from '../middleware/auth';

const router = Router();

// Public routes
router.post('/send-otp', body('phone').matches(/^[6-9]\d{9}$/), validateRequest, sendOTP);
router.post('/verify-otp', body('phone').matches(/^[6-9]\d{9}$/), body('otp').isLength({ min: 6, max: 6 }), validateRequest, verifyOTP);
router.post('/admin/login', body('username').notEmpty(), body('password').isLength({ min: 6 }), validateRequest, adminLogin);
router.post('/refresh', refreshToken);

// Protected user routes
router.get('/me', authenticateUser, getCurrentUser);
router.put('/profile', authenticateUser, updateProfile);
router.post('/logout', authenticateUser, logout);

export default router;