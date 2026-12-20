import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getProducts,
  getFeaturedProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
  getCategories,
} from '../controllers/products';
import { authenticateUser, authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

// Public routes
router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/categories', getCategories);
router.get('/:id', param('id').isMongoId(), validateRequest, getProductById);

// Admin routes
router.post('/', authenticateAdmin, requirePermission('products:write'), createProduct);
router.put('/:id', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, updateProduct);
router.delete('/:id', authenticateAdmin, requirePermission('products:delete'), param('id').isMongoId(), validateRequest, deleteProduct);
router.patch('/:id/toggle', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, toggleProductStatus);

export default router;