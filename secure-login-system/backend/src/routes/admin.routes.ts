import { Router } from 'express';
import { getUsers, updateUser, getAuditLogs, getSecurityReports } from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/users', getUsers);
router.put('/users/:id', updateUser);
router.get('/audit-logs', getAuditLogs);
router.get('/security-reports', getSecurityReports);

export default router;
