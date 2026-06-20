import { Router } from 'express';
import { getTwoFAStatus, setupTwoFA, verifyAndEnableTwoFA, disableTwoFA } from '../controllers/twofa.controller';
import { authenticate } from '../middleware/auth.middleware';
import { body } from 'express-validator';
import { validate } from '../middleware/validation.middleware';

const router = Router();

router.use(authenticate);

router.get('/status', getTwoFAStatus);
router.post('/setup', setupTwoFA);
router.post('/verify', [body('token').isLength({ min: 6, max: 6 }).isNumeric().withMessage('6-digit code required'), validate], verifyAndEnableTwoFA);
router.post('/disable', [body('token').isLength({ min: 6, max: 6 }).isNumeric().withMessage('6-digit code required'), validate], disableTwoFA);

export default router;
