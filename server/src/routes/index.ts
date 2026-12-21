import { Router } from 'express';
import authRoutes from './auth';
import productRoutes from './products';
import orderRoutes from './orders';
import cartRoutes from './cart';
import settingsRoutes from './settings';
import adminUserRoutes from './adminUsers';
import aiChatRoutes from './aiChat';
import offerRoutes from './offers';
import notificationRoutes from './notifications';
import inventoryRoutes from './inventory';
import reviewRoutes from './reviews';
import auditRoutes from './audit';

const router = Router();

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/cart', cartRoutes);
router.use('/settings', settingsRoutes);
router.use('/admin/users', adminUserRoutes);
router.use('/ai', aiChatRoutes);
router.use('/offers', offerRoutes);
router.use('/notifications', notificationRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/reviews', reviewRoutes);
router.use('/audit', auditRoutes);

export default router;