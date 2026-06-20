import { Router } from 'express';
import {
  register, login, logout, logoutAll,
  refreshToken, verifyEmail, forgotPassword, resetPassword,
} from '../controllers/auth.controller';
import {
  registerValidation, loginValidation,
  forgotPasswordValidation, resetPasswordValidation, validate,
} from '../middleware/validation.middleware';
import { authRateLimit, loginRateLimit, passwordResetRateLimit } from '../middleware/rateLimit.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.post('/register', authRateLimit, registerValidation, validate, register);
router.post('/login', loginRateLimit, loginValidation, validate, login);
router.post('/logout', authenticate, logout);
router.post('/logout-all', authenticate, logoutAll);
router.post('/refresh', refreshToken);
router.post('/verify-email', verifyEmail);
router.post('/forgot-password', passwordResetRateLimit, forgotPasswordValidation, validate, forgotPassword);
router.post('/reset-password', passwordResetRateLimit, resetPasswordValidation, validate, resetPassword);

export default router;
