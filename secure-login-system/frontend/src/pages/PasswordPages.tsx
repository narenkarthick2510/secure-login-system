import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { forgotPasswordSchema, resetPasswordSchema, ForgotPasswordForm, ResetPasswordForm } from '../../utils/validation';
import { authApi } from '../../services/api';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (data: ForgotPasswordForm) => {
    await authApi.forgotPassword(data.email);
    setSent(true);
  };

  const inputStyle = { width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' };

  return (
    <div className="fade-in min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div className="text-center mb-8">
          <p className="font-mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>ACCOUNT RECOVERY</p>
          <h1 className="text-3xl font-bold" style={{ color: 'var(--text)' }}>Reset password</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>Link expires in 15 minutes · Single use</p>
        </div>
        <div style={{ background: 'var(--surface)', border: '1px solid #00c8ff40', borderRadius: 12, padding: 28 }}>
          {sent ? (
            <div className="text-center py-4">
              <div className="text-5xl mb-4">📬</div>
              <p className="text-sm mb-4" style={{ color: '#00e676' }}>Reset link sent (if that email exists). Check your inbox.</p>
              <Link to="/login" style={{ color: 'var(--cyan)', fontSize: 14 }}>← Back to login</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="mb-6">
                <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Email</label>
                <input {...register('email')} type="email" placeholder="bruce@wayne.com" style={inputStyle} />
                {errors.email && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors.email.message}</p>}
              </div>
              <button type="submit" disabled={isSubmitting} style={{ width: '100%', background: 'var(--cyan)', color: '#080c12', border: 'none', borderRadius: 8, padding: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
                {isSubmitting ? 'Sending…' : 'Send reset link →'}
              </button>
              <p className="text-center mt-4 text-sm"><Link to="/login" style={{ color: 'var(--cyan)' }}>← Back to login</Link></p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [apiError, setApiError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordForm>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = async (data: ResetPasswordForm) => {
    setApiError('');
    try {
      await authApi.resetPassword({ token, ...data });
      navigate('/login?reset=1');
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Reset failed. The link may have expired.');
    }
  };

  const inputStyle = { width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' };

  return (
    <div className="fade-in min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div className="text-center mb-8">
          <p className="font-mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>ACCOUNT RECOVERY</p>
          <h1 className="text-3xl font-bold" style={{ color: 'var(--text)' }}>Set new password</h1>
        </div>
        <div style={{ background: 'var(--surface)', border: '1px solid #00c8ff40', borderRadius: 12, padding: 28 }}>
          {!token ? (
            <p style={{ color: 'var(--red)', textAlign: 'center' }}>Invalid or missing reset token. <Link to="/forgot-password" style={{ color: 'var(--cyan)' }}>Request a new one</Link></p>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)}>
              {apiError && <div style={{ background: '#ff4d6d12', border: '1px solid #ff4d6d40', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: 'var(--red)', fontSize: 13 }}>⚠ {apiError}</div>}
              {(['password', 'confirmPassword'] as const).map(f => (
                <div key={f} className="mb-4">
                  <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>{f === 'password' ? 'New Password' : 'Confirm Password'}</label>
                  <input {...register(f)} type="password" placeholder="••••••••••••" style={inputStyle} />
                  {errors[f] && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors[f]?.message}</p>}
                </div>
              ))}
              <button type="submit" disabled={isSubmitting} style={{ width: '100%', background: 'var(--cyan)', color: '#080c12', border: 'none', borderRadius: 8, padding: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 8 }}>
                {isSubmitting ? 'Resetting…' : 'Reset password →'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
