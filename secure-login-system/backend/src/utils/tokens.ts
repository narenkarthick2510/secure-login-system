import { randomBytes } from 'crypto';

export const generateSecureToken = (length = 32): string => {
  return randomBytes(length).toString('hex');
};

export const generateBackupCodes = (count = 10): string[] => {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = randomBytes(5).toString('hex').toUpperCase();
    codes.push(`${code.slice(0, 5)}-${code.slice(5)}`);
  }
  return codes;
};
