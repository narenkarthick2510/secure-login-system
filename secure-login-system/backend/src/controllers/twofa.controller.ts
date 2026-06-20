import { Request, Response } from 'express';
import { authenticator } from 'otplib';
import qrcode from 'qrcode';
import prisma from '../config/prisma';
import { generateBackupCodes } from '../utils/tokens';
import { createAuditLog, AuditAction } from '../services/audit.service';
import { config } from '../config';
import logger from '../utils/logger';

// GET /api/2fa/status
export const getTwoFAStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { twoFactorEnabled: true, backupCodes: true },
    });
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }
    res.json({ success: true, data: { enabled: user.twoFactorEnabled, backupCodesCount: user.backupCodes.length } });
  } catch (error) {
    logger.error('Get 2FA status error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/2fa/setup
export const setupTwoFA = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { id: true, email: true, twoFactorEnabled: true } });
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }
    if (user.twoFactorEnabled) { res.status(400).json({ success: false, message: '2FA is already enabled' }); return; }

    const secret = authenticator.generateSecret();
    const otpauthUrl = authenticator.keyuri(user.email, config.totp.issuer, secret);
    const qrCodeDataUrl = await qrcode.toDataURL(otpauthUrl);

    // Store secret temporarily (not yet active until verified)
    await prisma.user.update({ where: { id: user.id }, data: { twoFactorSecret: secret } });

    res.json({ success: true, data: { secret, qrCode: qrCodeDataUrl, otpauthUrl } });
  } catch (error) {
    logger.error('2FA setup error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/2fa/verify  (confirm setup)
export const verifyAndEnableTwoFA = async (req: Request, res: Response): Promise<void> => {
  const ip = req.ip || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  try {
    const { token } = req.body;
    if (!token) { res.status(400).json({ success: false, message: 'Token required' }); return; }

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { id: true, twoFactorSecret: true, twoFactorEnabled: true } });
    if (!user || !user.twoFactorSecret) { res.status(400).json({ success: false, message: 'Run /2fa/setup first' }); return; }
    if (user.twoFactorEnabled) { res.status(400).json({ success: false, message: '2FA is already enabled' }); return; }

    const isValid = authenticator.verify({ token, secret: user.twoFactorSecret });
    if (!isValid) { res.status(400).json({ success: false, message: 'Invalid code' }); return; }

    const backupCodes = generateBackupCodes(10);
    await prisma.user.update({ where: { id: user.id }, data: { twoFactorEnabled: true, backupCodes } });
    await createAuditLog({ userId: user.id, action: AuditAction.TWO_FA_ENABLED, ipAddress: ip, userAgent: ua });

    res.json({ success: true, message: '2FA enabled successfully', data: { backupCodes } });
  } catch (error) {
    logger.error('2FA verify error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/2fa/disable
export const disableTwoFA = async (req: Request, res: Response): Promise<void> => {
  const ip = req.ip || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  try {
    const { token } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { id: true, twoFactorSecret: true, twoFactorEnabled: true } });
    if (!user || !user.twoFactorEnabled) { res.status(400).json({ success: false, message: '2FA is not enabled' }); return; }

    const isValid = authenticator.verify({ token, secret: user.twoFactorSecret! });
    if (!isValid) { res.status(400).json({ success: false, message: 'Invalid code' }); return; }

    await prisma.user.update({ where: { id: user.id }, data: { twoFactorEnabled: false, twoFactorSecret: null, backupCodes: [] } });
    await createAuditLog({ userId: user.id, action: AuditAction.TWO_FA_DISABLED, ipAddress: ip, userAgent: ua });

    res.json({ success: true, message: '2FA disabled' });
  } catch (error) {
    logger.error('2FA disable error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
