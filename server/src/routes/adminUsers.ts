import { Router } from 'express';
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
import { authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin, requirePermission('users:read'));

router.get('/', getAdminUsers);
router.get('/permissions', getPermissions);
router.get('/:id', param('id').isMongoId(), validateRequest, getAdminUserById);
router.post('/', requirePermission('users:write'), body('username').isLength({ min: 3, max: 50 }), body('email').isEmail(), body('password').isLength({ min: 6 }), body('name').notEmpty(), body('role').optional().isIn(['super-admin', 'admin', 'manager', 'staff']), validateRequest, createAdminUser);
router.put('/:id', requirePermission('users:write'), param('id').isMongoId(), body('name').optional().isString(), body('email').optional().isEmail(), body('role').optional().isIn(['super-admin', 'admin', 'manager', 'staff']), body('isActive').optional().isBoolean(), body('permissions').optional().isArray(), validateRequest, updateAdminUser);
router.delete('/:id', requirePermission('users:write'), param('id').isMongoId(), validateRequest, deleteAdminUser);
router.post('/:id/reset-password', requirePermission('users:write'), param('id').isMongoId(), body('newPassword').isLength({ min: 6 }), validateRequest, resetAdminPassword);

export default router;