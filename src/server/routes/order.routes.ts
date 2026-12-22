import { Router } from 'express';
import { orderController } from '../controllers/order.controller';

const router = Router();

// Order Management Endpoints
router.get('/', orderController.getByTenant);
router.get('/:id', orderController.getById);
router.post('/', orderController.create);
router.patch('/:id/status', orderController.updateStatus);

export default router;
