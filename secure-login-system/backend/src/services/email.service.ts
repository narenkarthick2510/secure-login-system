import nodemailer from 'nodemailer';
import { config } from '../config';
import logger from '../utils/logger';

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

const baseTemplate = (content: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0d1117; color: #e6edf3; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: #161b22; border: 1px solid #30363d; border-radius: 12px; overflow: hidden; }
    .header { background: linear-gradient(135deg, #00d4ff, #7b2fff); padding: 32px; text-align: center; }
    .header h1 { color: #fff; margin: 0; font-size: 24px; letter-spacing: 2px; }
    .body { padding: 32px; }
    .body p { color: #8b949e; line-height: 1.6; }
    .btn { display: inline-block; background: linear-gradient(135deg, #00d4ff, #7b2fff); color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 16px 0; }
    .code { background: #0d1117; border: 1px solid #30363d; border-radius: 8px; padding: 16px; font-family: monospace; font-size: 20px; letter-spacing: 4px; text-align: center; color: #00d4ff; margin: 16px 0; }
    .footer { padding: 16px 32px; text-align: center; border-top: 1px solid #30363d; }
    .footer p { color: #484f58; font-size: 12px; }
    .warning { background: rgba(255,170,0,0.1); border: 1px solid rgba(255,170,0,0.3); border-radius: 8px; padding: 12px 16px; margin: 16px 0; }
    .warning p { color: #ffaa00; margin: 0; font-size: 13px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>🔐 SECURE LOGIN</h1></div>
    <div class="body">${content}</div>
    <div class="footer"><p>© 2026 SecureLogin. If you didn't request this email, please ignore it or contact support.</p></div>
  </div>
</body>
</html>
`;

export const sendVerificationEmail = async (email: string, token: string, name: string): Promise<void> => {
  const verificationUrl = `${config.clientUrl}/verify-email?token=${token}`;
  
  const content = `
    <h2 style="color:#e6edf3">Verify your email, ${name.split(' ')[0]}</h2>
    <p>Thanks for registering. Click the button below to verify your email address and activate your account.</p>
    <div style="text-align:center"><a href="${verificationUrl}" class="btn">Verify Email Address</a></div>
    <p>Or copy this link: <code style="color:#00d4ff;font-size:12px">${verificationUrl}</code></p>
    <div class="warning"><p>⚠️ This link expires in 24 hours and can only be used once.</p></div>
  `;

  await transporter.sendMail({
    from: `"SecureLogin" <${config.email.from}>`,
    to: email,
    subject: 'Verify your email address',
    html: baseTemplate(content),
  });

  logger.info(`Verification email sent to ${email}`);
};

export const sendPasswordResetEmail = async (email: string, token: string, name: string): Promise<void> => {
  const resetUrl = `${config.clientUrl}/reset-password?token=${token}`;

  const content = `
    <h2 style="color:#e6edf3">Password Reset Request</h2>
    <p>Hi ${name.split(' ')[0]}, we received a request to reset your password.</p>
    <div style="text-align:center"><a href="${resetUrl}" class="btn">Reset Password</a></div>
    <p>Or copy this link: <code style="color:#00d4ff;font-size:12px">${resetUrl}</code></p>
    <div class="warning"><p>⚠️ This link expires in 15 minutes and can only be used once. If you didn't request this, your account may be at risk — change your password immediately.</p></div>
  `;

  await transporter.sendMail({
    from: `"SecureLogin" <${config.email.from}>`,
    to: email,
    subject: 'Reset your password',
    html: baseTemplate(content),
  });

  logger.info(`Password reset email sent to ${email}`);
};

export const sendSecurityAlertEmail = async (email: string, name: string, action: string, ipAddress: string): Promise<void> => {
  const content = `
    <h2 style="color:#e6edf3">Security Alert</h2>
    <p>Hi ${name.split(' ')[0]}, we detected the following activity on your account:</p>
    <div class="code">${action}</div>
    <p>IP Address: <strong style="color:#00d4ff">${ipAddress}</strong></p>
    <div class="warning"><p>⚠️ If this wasn't you, please reset your password immediately and enable 2FA.</p></div>
  `;

  await transporter.sendMail({
    from: `"SecureLogin" <${config.email.from}>`,
    to: email,
    subject: `Security Alert: ${action}`,
    html: baseTemplate(content),
  });
};
