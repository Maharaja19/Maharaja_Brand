import { Router } from 'express';
import { param, query, body } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getStockLevels,
  getStockLevelById,
  getLowStock,
  getStockMovementsByProduct,
  adjustStockLevel,
  syncStockFromVariants,
} from '../controllers/inventory';
import { authenticateAdmin, requirePermission } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin, requirePermission('inventory:read'));

router.get('/', getStockLevels);
router.get('/low-stock', getLowStock);
router.get('/sync', requirePermission('inventory:write'), syncStockFromVariants);
router.get('/:productId/:variantId', param('productId').isMongoId(), param('variantId').isMongoId(), validateRequest, getStockLevelById);
router.get('/:productId/:variantId/movements', param('productId').isMongoId(), param('variantId').isMongoId(), query('limit').optional().isInt({ min: 1, max: 200 }), validateRequest, getStockMovementsByProduct);
router.post('/adjust', requirePermission('inventory:write'), body('productId').isMongoId(), body('variantId').isMongoId(), body('quantity').isInt({ min: 1 }), body('type').isIn(['in', 'out', 'adjustment', 'return', 'waste']), body('reason').notEmpty(), body('referenceType').optional().isIn(['order', 'purchase', 'adjustment', 'return']), body('referenceId').optional().isMongoId(), body('batchNumber').optional().isString(), body('expiryDate').optional().isISO8601(), validateRequest, adjustStockLevel);

export default router;