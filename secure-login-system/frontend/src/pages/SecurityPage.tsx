import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema, ChangePasswordForm } from '../utils/validation';
import { userApi } from '../services/api';
import { getPasswordStrength } from '../utils/passwordStrength';

export default function SecurityPage() {
  const [status, setStatus] = useState<{ type: string; message: string } | null>(null);
  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm<ChangePasswordForm>({ resolver: zodResolver(changePasswordSchema) });
  const newPw = watch('newPassword', '');
  const strength = getPasswordStrength(newPw);

  const onSubmit = async (data: ChangePasswordForm) => {
    setStatus(null);
    try {
      await userApi.changePassword(data);
      setStatus({ type: 'success', message: 'Password changed. All other sessions have been terminated.' });
      reset();
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || 'Failed to change password.' });
    }
  };

  const inputStyle = (hasError?: boolean) => ({ width: '100%', background: 'var(--bg)', border: `1px solid ${hasError ? '#ff4d6d' : 'var(--border)'}`, borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' });

  return (
    <div className="fade-in">
      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Account Security</p>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 28 }}>Security Center</h1>

      {status && (
        <div style={{ background: status.type === 'success' ? '#00e67612' : '#ff4d6d12', border: `1px solid ${status.type === 'success' ? '#00e67640' : '#ff4d6d40'}`, borderRadius: 8, padding: '10px 14px', marginBottom: 20, color: status.type === 'success' ? '#00e676' : '#ff4d6d', fontSize: 13 }}>
          {status.message}
        </div>
      )}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 28 }}>
        <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 4 }}>Change Password</p>
        <p style={{ color: '#5a7a9a', fontSize: 13, marginBottom: 20 }}>Hashed with Argon2id. Last 5 passwords can't be reused.</p>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 1.5, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Current Password</label>
            <input {...register('currentPassword')} type="password" style={inputStyle(!!errors.currentPassword)} />
            {errors.currentPassword && <p style={{ color: '#ff4d6d', fontSize: 12, marginTop: 4 }}>⚠ {errors.currentPassword.message}</p>}
          </div>

          <div style={{ marginBottom: 8 }}>
            <label style={{ display: 'block', fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 1.5, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>New Password</label>
            <input {...register('newPassword')} type="password" placeholder="NewStrongPass@2026" style={inputStyle(!!errors.newPassword)} />
            {errors.newPassword && <p style={{ color: '#ff4d6d', fontSize: 12, marginTop: 4 }}>⚠ {errors.newPassword.message}</p>}
          </div>

          {newPw && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                {[1,2,3,4,5].map(i => <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= strength.score ? strength.color : 'var(--border)' }} />)}
              </div>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: strength.color }}>{strength.label}</span>
            </div>
          )}

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 1.5, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Confirm New Password</label>
            <input {...register('confirmPassword')} type="password" style={inputStyle(!!errors.confirmPassword)} />
            {errors.confirmPassword && <p style={{ color: '#ff4d6d', fontSize: 12, marginTop: 4 }}>⚠ {errors.confirmPassword.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} style={{ background: '#00c8ff', color: '#080c12', border: 'none', borderRadius: 8, padding: '10px 24px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            {isSubmitting ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
}
