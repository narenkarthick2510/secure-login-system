import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { hashPassword, verifyPassword } from '../utils/password';
import { createAuditLog, AuditAction } from '../services/audit.service';
import logger from '../utils/logger';

// GET /api/user/profile
export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, fullName: true, username: true, email: true, role: true, emailVerified: true, twoFactorEnabled: true, createdAt: true, updatedAt: true },
    });
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }
    res.json({ success: true, data: { user } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/user/profile
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  const ip = req.ip || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  try {
    const { fullName, username } = req.body;
    const existing = await prisma.user.findFirst({ where: { username, NOT: { id: req.user!.userId } } });
    if (existing) { res.status(409).json({ success: false, message: 'Username already taken' }); return; }

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { fullName, username },
      select: { id: true, fullName: true, username: true, email: true, role: true },
    });
    await createAuditLog({ userId: req.user!.userId, action: AuditAction.PROFILE_UPDATED, ipAddress: ip, userAgent: ua });
    res.json({ success: true, message: 'Profile updated', data: { user } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/user/password
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  const ip = req.ip || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { passwordHistory: { orderBy: { createdAt: 'desc' }, take: 5 } },
    });
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }

    const valid = await verifyPassword(user.passwordHash, currentPassword);
    if (!valid) { res.status(401).json({ success: false, message: 'Current password is incorrect' }); return; }

    for (const h of user.passwordHistory) {
      if (await verifyPassword(h.passwordHash, newPassword)) {
        res.status(400).json({ success: false, message: 'Cannot reuse one of your last 5 passwords' }); return;
      }
    }

    const newHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } }),
      prisma.passwordHistory.create({ data: { userId: user.id, passwordHash: newHash } }),
      prisma.session.updateMany({ where: { userId: user.id, NOT: { id: req.user!.sessionId } }, data: { isActive: false } }),
    ]);

    await createAuditLog({ userId: user.id, action: AuditAction.PASSWORD_CHANGED, ipAddress: ip, userAgent: ua });
    res.json({ success: true, message: 'Password changed. Other sessions have been terminated.' });
  } catch (error) {
    logger.error('Change password error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/user/sessions
export const getSessions = async (req: Request, res: Response): Promise<void> => {
  try {
    const sessions = await prisma.session.findMany({
      where: { userId: req.user!.userId, isActive: true, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: { sessions } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// DELETE /api/user/sessions/:id
export const terminateSession = async (req: Request, res: Response): Promise<void> => {
  const ip = req.ip || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  try {
    const { id } = req.params;
    const session = await prisma.session.findFirst({ where: { id, userId: req.user!.userId } });
    if (!session) { res.status(404).json({ success: false, message: 'Session not found' }); return; }

    await prisma.session.update({ where: { id }, data: { isActive: false } });
    await createAuditLog({ userId: req.user!.userId, action: AuditAction.SESSION_TERMINATED, ipAddress: ip, userAgent: ua, metadata: { sessionId: id } });
    res.json({ success: true, message: 'Session terminated' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
