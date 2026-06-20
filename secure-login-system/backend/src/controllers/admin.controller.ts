import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { createAuditLog, AuditAction } from '../services/audit.service';
import logger from '../utils/logger';

// GET /api/admin/users
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip, take: limit,
        select: { id: true, fullName: true, username: true, email: true, role: true, emailVerified: true, twoFactorEnabled: true, isActive: true, isLocked: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    res.json({ success: true, data: { users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/admin/users/:id
export const updateUser = async (req: Request, res: Response): Promise<void> => {
  const ip = req.ip || 'unknown';
  const ua = req.headers['user-agent'] || 'unknown';
  try {
    const { id } = req.params;
    const { isActive, isLocked, role } = req.body;

    if (id === req.user!.userId) { res.status(400).json({ success: false, message: 'Cannot modify your own account via admin panel' }); return; }

    const user = await prisma.user.update({
      where: { id },
      data: { ...(isActive !== undefined && { isActive }), ...(isLocked !== undefined && { isLocked }), ...(role && { role }) },
      select: { id: true, fullName: true, email: true, role: true, isActive: true, isLocked: true },
    });

    if (role) await createAuditLog({ userId: req.user!.userId, action: AuditAction.ROLE_CHANGED, ipAddress: ip, userAgent: ua, metadata: { targetUserId: id, newRole: role } });
    if (isActive === false) await createAuditLog({ userId: req.user!.userId, action: AuditAction.ACCOUNT_DISABLED, ipAddress: ip, userAgent: ua, metadata: { targetUserId: id } });

    res.json({ success: true, message: 'User updated', data: { user } });
  } catch (error) {
    logger.error('Admin update user error', { error });
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/admin/audit-logs
export const getAuditLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        skip, take: limit,
        include: { user: { select: { fullName: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.count(),
    ]);

    res.json({ success: true, data: { logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/admin/security-reports
export const getSecurityReports = async (req: Request, res: Response): Promise<void> => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [totalUsers, activeUsers, lockedUsers, failedLogins, activeSessions, twoFAUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isLocked: true } }),
      prisma.loginAttempt.count({ where: { successful: false, createdAt: { gte: since } } }),
      prisma.session.count({ where: { isActive: true, expiresAt: { gt: new Date() } } }),
      prisma.user.count({ where: { twoFactorEnabled: true } }),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers, activeUsers, lockedUsers,
        failedLoginsLast24h: failedLogins,
        activeSessions,
        twoFAAdoptionRate: totalUsers > 0 ? Math.round((twoFAUsers / totalUsers) * 100) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
