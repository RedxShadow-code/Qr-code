import { Router } from 'express';
import { auditController } from '../controllers/audit.controller';

const router = Router();

router.get('/', auditController.getLogs);
router.get('/health', auditController.getHealth);

export default router;
