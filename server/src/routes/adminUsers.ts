import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
import { body, param } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getAdminUsers,
  getAdminUserById,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  resetAdminPassword,
  getPermissions,
} from '../controllers/adminUsers';
import { authenticateAdmin, requirePermission, requireOwner } from '../middleware/auth';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

router.use(authenticateAdmin, requirePermission('users:read'));

router.get('/', asyncHandler(getAdminUsers));
router.get('/permissions', asyncHandler(getPermissions));
router.get('/:id', param('id').isMongoId(), validateRequest, asyncHandler(getAdminUserById));

// Owner-only (Father / super-admin) per approved BRD §6.1
router.post('/', requireOwner, body('username').isLength({ min: 3, max: 50 }), body('email').isEmail(), body('password').isLength({ min: 6 }), body('name').notEmpty(), body('role').optional().isIn(['super-admin', 'admin', 'manager', 'staff']), validateRequest, asyncHandler(createAdminUser));
router.put('/:id', requireOwner, param('id').isMongoId(), body('name').optional().isString(), body('email').optional().isEmail(), body('role').optional().isIn(['super-admin', 'admin', 'manager', 'staff']), body('isActive').optional().isBoolean(), body('permissions').optional().isArray(), validateRequest, asyncHandler(updateAdminUser));
router.delete('/:id', requireOwner, param('id').isMongoId(), validateRequest, asyncHandler(deleteAdminUser));
router.post('/:id/reset-password', requireOwner, param('id').isMongoId(), body('newPassword').isLength({ min: 6 }), validateRequest, asyncHandler(resetAdminPassword));

export default router;
