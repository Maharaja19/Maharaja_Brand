import { Router } from 'express';
import { body, param } from 'express-validator';
import { validateRequest } from '../middleware/validation';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from '../controllers/cart';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.use(authenticateUser);

router.get('/', getCart);
router.post('/', body('productId').isMongoId(), body('variantId').isMongoId(), body('quantity').optional().isInt({ min: 1 }), validateRequest, addToCart);
router.put('/:itemId', param('itemId').isMongoId(), body('quantity').isInt({ min: 0 }), validateRequest, updateCartItem);
router.delete('/:itemId', param('itemId').isMongoId(), validateRequest, removeFromCart);
router.delete('/', clearCart);

export default router;