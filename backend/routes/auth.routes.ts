import { Router } from 'express';
import { authController } from '../controllers/auth.controller';

const router = Router();

// Authentication
router.post('/register', authController.register);
router.post('/login', authController.login);

// Test Credentials Engine (Super Admin & Developer Roster)
router.get('/credentials', authController.getCredentials);
router.post('/credentials', authController.addCredential);
router.patch('/credentials/:id/status', authController.updateCredentialStatus);
router.delete('/credentials/:id', authController.deleteCredential);

export default router;
