export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'MODERATOR' | 'USER';
  emailVerified: boolean;
  twoFactorEnabled: boolean;
}

export interface Session {
  id: string;
  ipAddress: string;
  userAgent: string;
  device?: string;
  createdAt: string;
  expiresAt: string;
  lastActiveAt: string;
  isActive: boolean;
}

export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
  user?: { fullName: string; email: string };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: { field: string; message: string }[];
}
