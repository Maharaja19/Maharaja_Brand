import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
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

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

const router = Router();

router.use(authenticateUser);

router.get('/', asyncHandler(getCart));
router.post('/', body('productId').isMongoId(), body('variantId').isMongoId(), body('quantity').optional().isInt({ min: 1 }), validateRequest, asyncHandler(addToCart));
router.put('/:itemId', param('itemId').isMongoId(), body('quantity').isInt({ min: 0 }), validateRequest, asyncHandler(updateCartItem));
router.delete('/:itemId', param('itemId').isMongoId(), validateRequest, asyncHandler(removeFromCart));
router.delete('/', asyncHandler(clearCart));

export default router;
