import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';

const router = Router();

// Analytics & Metrics Endpoints
router.get('/scalability', analyticsController.getScalabilityReport);
router.get('/', analyticsController.getSummary);
router.get('/:tenantId', analyticsController.getSummary);

export default router;
