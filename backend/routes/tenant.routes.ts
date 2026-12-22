import { Router } from 'express';
import { tenantController } from '../controllers/tenant.controller';

const router = Router();

router.get('/', tenantController.getAll);
router.get('/:id', tenantController.getByIdOrSlug);
router.post('/', tenantController.create);
router.patch('/:id/status', tenantController.updateStatus);

export default router;
