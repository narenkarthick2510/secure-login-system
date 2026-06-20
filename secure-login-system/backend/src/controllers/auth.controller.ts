import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/prisma';
import { hashPassword, verifyPassword } from '../utils/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { generateSecureToken } from '../utils/tokens';
import { sendVerificationEmail, sendPasswordResetEmail, sendSecurityAlertEmail } from '../services/email.service';
import { createAuditLog, AuditAction } from '../services/audit.service';
import { config } from '../config';
import logger from '../utils/logger';

const getClientInfo = (req: Request) => ({
  ip: req.ip || req.socket.remoteAddress || 'unknown',
  userAgent: req.headers['user-agent'] || 'unknown',
});

const setAuthCookies = (res: Response, accessToken: string, refreshToken: string) => {
  const isProduction = config.nodeEnv === 'production';
  
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000, // 15 min
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const clearAuthCookies = (res: Response) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
};

// POST /api/auth/register
export const register = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    const { fullName, username, email, password } = req.body;

    // Check for existing user
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: existingUser.email === email ? 'Email already in use' : 'Username already taken',
      });
      return;
    }

    const passwordHash = await hashPassword(password);
    const verificationToken = generateSecureToken();
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const user = await prisma.user.create({
      data: {
        fullName,
        username,
        email,
        passwordHash,
        passwordHistory: {
          create: { passwordHash },
        },
        verificationTokens: {
          create: {
            token: verificationToken,
            expiresAt: tokenExpiry,
          },
        },
      },
      select: { id: true, fullName: true, username: true, email: true, role: true, createdAt: true },
    });

    await sendVerificationEmail(email, verificationToken, fullName);
    await createAuditLog({ userId: user.id, action: AuditAction.REGISTER, ipAddress: ip, userAgent });

    res.status(201).json({
      success: true,
      message: 'Account created successfully. Please check your email to verify your account.',
      data: { user },
    });
  } catch (error) {
    logger.error('Registration error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    const { identifier, password, totpCode } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    // Record attempt regardless of result (prevent timing attacks)
    const recordAttempt = async (userId: string | undefined, successful: boolean) => {
      await prisma.loginAttempt.create({
        data: {
          userId,
          email: identifier,
          ipAddress: ip,
          successful,
        },
      });
    };

    if (!user) {
      await recordAttempt(undefined, false);
      res.status(401).json({ success: false, message: 'Invalid credentials' });
      return;
    }

    // Check if account is locked
    if (user.isLocked && user.lockedUntil) {
      if (user.lockedUntil > new Date()) {
        const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
        res.status(423).json({
          success: false,
          message: `Account locked. Try again in ${minutesLeft} minute(s).`,
        });
        return;
      } else {
        // Unlock account if lockout period has passed
        await prisma.user.update({
          where: { id: user.id },
          data: { isLocked: false, lockedUntil: null },
        });
      }
    }

    if (!user.isActive) {
      res.status(403).json({ success: false, message: 'Account has been deactivated' });
      return;
    }

    const passwordValid = await verifyPassword(user.passwordHash, password);

    if (!passwordValid) {
      await recordAttempt(user.id, false);
      await createAuditLog({ userId: user.id, action: AuditAction.LOGIN_FAILURE, ipAddress: ip, userAgent });

      // Count recent failed attempts
      const recentFailures = await prisma.loginAttempt.count({
        where: {
          userId: user.id,
          successful: false,
          createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
        },
      });

      if (recentFailures >= config.security.maxLoginAttempts) {
        const lockUntil = new Date(Date.now() + config.security.lockoutDurationMinutes * 60 * 1000);
        await prisma.user.update({
          where: { id: user.id },
          data: { isLocked: true, lockedUntil: lockUntil },
        });
        await createAuditLog({ userId: user.id, action: AuditAction.ACCOUNT_LOCKED, ipAddress: ip, userAgent, metadata: { lockUntil } });
        res.status(423).json({
          success: false,
          message: `Too many failed attempts. Account locked for ${config.security.lockoutDurationMinutes} minutes.`,
        });
        return;
      }

      res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        attemptsRemaining: config.security.maxLoginAttempts - recentFailures,
      });
      return;
    }

    // 2FA check
    if (user.twoFactorEnabled) {
      if (!totpCode) {
        res.status(200).json({
          success: true,
          requiresTwoFactor: true,
          message: 'Please provide your 2FA code',
        });
        return;
      }

      const { authenticator } = await import('otplib');
      const isValidTotp = authenticator.verify({ token: totpCode, secret: user.twoFactorSecret! });

      if (!isValidTotp) {
        // Check backup codes
        const backupCodeIndex = user.backupCodes.indexOf(totpCode.toUpperCase());
        if (backupCodeIndex === -1) {
          await recordAttempt(user.id, false);
          res.status(401).json({ success: false, message: 'Invalid 2FA code' });
          return;
        }
        // Remove used backup code
        const updatedCodes = user.backupCodes.filter((_, i) => i !== backupCodeIndex);
        await prisma.user.update({ where: { id: user.id }, data: { backupCodes: updatedCodes } });
      }

      await createAuditLog({ userId: user.id, action: AuditAction.TWO_FA_VERIFIED, ipAddress: ip, userAgent });
    }

    // Create session
    const sessionToken = generateSecureToken();
    const sessionExpiry = new Date(Date.now() + config.session.timeoutMinutes * 60 * 1000);

    const session = await prisma.session.create({
      data: {
        userId: user.id,
        sessionToken,
        ipAddress: ip,
        userAgent,
        expiresAt: sessionExpiry,
      },
    });

    const tokenPayload = { userId: user.id, email: user.email, role: user.role, sessionId: session.id };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    setAuthCookies(res, accessToken, refreshToken);
    await recordAttempt(user.id, true);
    await createAuditLog({ userId: user.id, action: AuditAction.LOGIN_SUCCESS, ipAddress: ip, userAgent });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          fullName: user.fullName,
          username: user.username,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          twoFactorEnabled: user.twoFactorEnabled,
        },
      },
    });
  } catch (error) {
    logger.error('Login error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/logout
export const logout = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    const sessionId = req.user?.sessionId;
    if (sessionId) {
      await prisma.session.updateMany({
        where: { id: sessionId },
        data: { isActive: false },
      });
    }

    clearAuthCookies(res);
    await createAuditLog({ userId: req.user?.userId, action: AuditAction.LOGOUT, ipAddress: ip, userAgent });

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    logger.error('Logout error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/logout-all
export const logoutAll = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    await prisma.session.updateMany({
      where: { userId: req.user?.userId, isActive: true },
      data: { isActive: false },
    });

    clearAuthCookies(res);
    await createAuditLog({ userId: req.user?.userId, action: AuditAction.LOGOUT_ALL, ipAddress: ip, userAgent });

    res.json({ success: true, message: 'Logged out from all devices' });
  } catch (error) {
    logger.error('Logout all error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/refresh
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      res.status(401).json({ success: false, message: 'No refresh token provided' });
      return;
    }

    const payload = verifyRefreshToken(token);
    
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ success: false, message: 'User not found or inactive' });
      return;
    }

    const newPayload = { userId: user.id, email: user.email, role: user.role, sessionId: payload.sessionId };
    const newAccessToken = generateAccessToken(newPayload);
    const newRefreshToken = generateRefreshToken(newPayload);

    setAuthCookies(res, newAccessToken, newRefreshToken);
    res.json({ success: true, message: 'Token refreshed' });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
};

// POST /api/auth/verify-email
export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    const { token } = req.body;

    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verificationToken || verificationToken.used || verificationToken.expiresAt < new Date()) {
      res.status(400).json({ success: false, message: 'Invalid or expired verification token' });
      return;
    }

    await prisma.$transaction([
      prisma.verificationToken.update({ where: { id: verificationToken.id }, data: { used: true } }),
      prisma.user.update({ where: { id: verificationToken.userId }, data: { emailVerified: true } }),
    ]);

    await createAuditLog({ userId: verificationToken.userId, action: AuditAction.EMAIL_VERIFIED, ipAddress: ip, userAgent });

    res.json({ success: true, message: 'Email verified successfully' });
  } catch (error) {
    logger.error('Email verification error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    // Always return success to prevent email enumeration
    if (!user) {
      res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
      return;
    }

    // Invalidate existing reset tokens
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    const resetToken = generateSecureToken();
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      },
    });

    await sendPasswordResetEmail(user.email, resetToken, user.fullName);
    await createAuditLog({ userId: user.id, action: AuditAction.PASSWORD_RESET_REQUEST, ipAddress: ip, userAgent });

    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (error) {
    logger.error('Forgot password error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/reset-password
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  const { ip, userAgent } = getClientInfo(req);

  try {
    const { token, password } = req.body;

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: { include: { passwordHistory: { orderBy: { createdAt: 'desc' }, take: 5 } } } },
    });

    if (!resetToken || resetToken.used || resetToken.expiresAt < new Date()) {
      res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
      return;
    }

    // Check password history
    for (const histEntry of resetToken.user.passwordHistory) {
      const isReused = await verifyPassword(histEntry.passwordHash, password);
      if (isReused) {
        res.status(400).json({ success: false, message: 'Cannot reuse one of your last 5 passwords' });
        return;
      }
    }

    const newHash = await hashPassword(password);

    await prisma.$transaction([
      prisma.passwordResetToken.update({ where: { id: resetToken.id }, data: { used: true } }),
      prisma.user.update({ where: { id: resetToken.userId }, data: { passwordHash: newHash } }),
      prisma.passwordHistory.create({ data: { userId: resetToken.userId, passwordHash: newHash } }),
      // Invalidate all sessions on password reset
      prisma.session.updateMany({ where: { userId: resetToken.userId }, data: { isActive: false } }),
    ]);

    await createAuditLog({ userId: resetToken.userId, action: AuditAction.PASSWORD_RESET, ipAddress: ip, userAgent });
    await sendSecurityAlertEmail(resetToken.user.email, resetToken.user.fullName, 'Password was reset', ip);

    res.json({ success: true, message: 'Password reset successfully. Please log in with your new password.' });
  } catch (error) {
    logger.error('Reset password error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
