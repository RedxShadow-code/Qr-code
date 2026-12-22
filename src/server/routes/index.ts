import { Router } from 'express';
import orderRoutes from './order.routes';
import menuRoutes from './menu.routes';
import analyticsRoutes from './analytics.routes';

const router = Router();

// Modular Firestore-integrated routes
router.use('/orders', orderRoutes);
router.use('/menu', menuRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
