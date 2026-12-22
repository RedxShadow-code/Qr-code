import { Router } from 'express';
import authRoutes from './auth.routes';
import tenantRoutes from './tenant.routes';
import menuRoutes from './menu.routes';
import orderRoutes from './order.routes';
import auditRoutes from './audit.routes';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/tenants', tenantRoutes);
apiRouter.use('/menu', menuRoutes);
apiRouter.use('/orders', orderRoutes);
apiRouter.use('/audit', auditRoutes);

export default apiRouter;
