import prisma from '../config/prisma';
import logger from '../utils/logger';

export enum AuditAction {
  REGISTER = 'USER_REGISTERED',
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILURE = 'LOGIN_FAILURE',
  LOGOUT = 'LOGOUT',
  LOGOUT_ALL = 'LOGOUT_ALL_DEVICES',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  PASSWORD_RESET_REQUEST = 'PASSWORD_RESET_REQUESTED',
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFIED = 'EMAIL_VERIFIED',
  TWO_FA_ENABLED = 'TWO_FA_ENABLED',
  TWO_FA_DISABLED = 'TWO_FA_DISABLED',
  TWO_FA_VERIFIED = 'TWO_FA_VERIFIED',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
  ACCOUNT_UNLOCKED = 'ACCOUNT_UNLOCKED',
  SESSION_TERMINATED = 'SESSION_TERMINATED',
  ROLE_CHANGED = 'ROLE_CHANGED',
  PROFILE_UPDATED = 'PROFILE_UPDATED',
  ACCOUNT_DISABLED = 'ACCOUNT_DISABLED',
}

interface AuditLogData {
  userId?: string;
  action: AuditAction;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export const createAuditLog = async (data: AuditLogData): Promise<void> => {
  try {
    await prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        metadata: data.metadata,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });

    logger.info(`Audit: ${data.action}`, {
      userId: data.userId,
      ipAddress: data.ipAddress,
      metadata: data.metadata,
    });
  } catch (error) {
    logger.error('Failed to create audit log', { error, data });
  }
};
