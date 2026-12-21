import express, { Router, Request, Response, NextFunction, RequestHandler } from 'express';
import { param } from 'express-validator';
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
  validateProductPackaging,
  getImageUploadStatus,
  uploadProductImage,
  deleteProductImage,
} from '../controllers/products';
import { authenticateAdmin, requirePermission } from '../middleware/auth';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

// Admin static routes (before dynamic /:id)
router.get('/images/status', authenticateAdmin, requirePermission('products:write'), asyncHandler(getImageUploadStatus));

// Public routes
router.get('/', asyncHandler(getProducts));
router.get('/featured', asyncHandler(getFeaturedProducts));
router.get('/categories', asyncHandler(getCategories));
router.get('/:id', param('id').isMongoId(), validateRequest, asyncHandler(getProductById));
router.post('/:id/validate-packaging', param('id').isMongoId(), validateRequest, asyncHandler(validateProductPackaging));

// Admin routes
router.post('/', authenticateAdmin, requirePermission('products:write'), asyncHandler(createProduct));
router.put('/:id', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, asyncHandler(updateProduct));
router.delete('/:id', authenticateAdmin, requirePermission('products:delete'), param('id').isMongoId(), validateRequest, asyncHandler(deleteProduct));
router.patch('/:id/toggle', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, asyncHandler(toggleProductStatus));
router.post('/:id/images', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }), asyncHandler(uploadProductImage));
router.delete('/:id/images', authenticateAdmin, requirePermission('products:write'), param('id').isMongoId(), validateRequest, asyncHandler(deleteProductImage));

export default router;
