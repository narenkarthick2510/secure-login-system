import { Router } from 'express';
import { getProfile, updateProfile, changePassword, getSessions, terminateSession } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { changePasswordValidation, validate } from '../middleware/validation.middleware';
import { body } from 'express-validator';

const router = Router();

router.use(authenticate);

router.get('/profile', getProfile);
router.put('/profile', [
  body('fullName').trim().isLength({ min: 2, max: 100 }),
  body('username').trim().isLength({ min: 4, max: 30 }).matches(/^[a-zA-Z0-9_]+$/),
  validate,
], updateProfile);
router.put('/password', changePasswordValidation, validate, changePassword);
router.get('/sessions', getSessions);
router.delete('/sessions/:id', terminateSession);

export default router;
