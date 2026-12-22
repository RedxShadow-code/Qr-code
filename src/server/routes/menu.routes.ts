import { Router } from 'express';
import { menuController } from '../controllers/menu.controller';

const router = Router();

// Menu Hierarchy & Dish Availability Endpoints
router.get('/:tenantId', menuController.getMenu);
router.patch('/:tenantId/dishes/:dishId/stock', menuController.toggleStock);
router.post('/:tenantId/dishes', menuController.addDish);
router.put('/:tenantId/dishes/:dishId', menuController.updateDish);
router.delete('/:tenantId/dishes/:dishId', menuController.deleteDish);
router.post('/:tenantId/categories', menuController.addCategory);

export default router;
