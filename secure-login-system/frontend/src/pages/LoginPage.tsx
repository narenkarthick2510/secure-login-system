import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { loginSchema, LoginForm } from '../../utils/validation';
import { authApi } from '../../services/api';
import { userApi } from '../../services/api';
import { useAuthStore } from '../../store/auth.store';

export default function LoginPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore(s => s.setUser);
  const [step, setStep] = useState<'credentials' | 'totp'>('credentials');
  const [totpCode, setTotpCode] = useState('');
  const [pendingData, setPendingData] = useState<LoginForm | null>(null);
  const [apiError, setApiError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onCredentials = async (data: LoginForm) => {
    setApiError('');
    try {
      const res = await authApi.login(data);
      if (res.data.requiresTwoFactor) {
        setPendingData(data);
        setStep('totp');
        return;
      }
      const profile = await userApi.getProfile();
      setUser(profile.data.data.user);
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Invalid credentials';
      const remaining = err.response?.data?.attemptsRemaining;
      setApiError(remaining ? `${msg} (${remaining} attempts left)` : msg);
    }
  };

  const onTotp = async () => {
    if (!totpCode || !pendingData) return;
    setApiError('');
    try {
      await authApi.login({ ...pendingData, totpCode } as any);
      const profile = await userApi.getProfile();
      setUser(profile.data.data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Invalid 2FA code');
    }
  };

  const inputStyle = (hasError?: boolean) => ({
    width: '100%', background: 'var(--bg)', border: `1px solid ${hasError ? 'var(--red)' : 'var(--border)'}`,
    borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none',
  });

  return (
    <div className="fade-in min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div className="text-center mb-8">
          <p className="font-mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>SECURE LOGIN SYSTEM</p>
          <h1 className="text-3xl font-bold" style={{ color: 'var(--text)' }}>{step === 'totp' ? 'Two-factor auth' : 'Sign in'}</h1>
        </div>

        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 12 }}>
          {/* Signature scan-line element */}
          <div className="scanline" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg, transparent, rgba(0,200,255,0.6), transparent)', zIndex: 1, pointerEvents: 'none' }} />
          <div style={{ background: 'var(--surface)', border: '1px solid #00c8ff40', borderRadius: 12, padding: 28, boxShadow: '0 0 30px rgba(0,200,255,0.06)' }}>
            {apiError && (
              <div style={{ background: '#ff4d6d12', border: '1px solid #ff4d6d40', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: 'var(--red)', fontSize: 13 }}>
                ⚠ {apiError}
              </div>
            )}

            {step === 'credentials' ? (
              <form onSubmit={handleSubmit(onCredentials)}>
                <div className="mb-4">
                  <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Email or Username</label>
                  <input {...register('identifier')} placeholder="bruce@wayne.com" style={inputStyle(!!errors.identifier)} />
                  {errors.identifier && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors.identifier.message}</p>}
                </div>
                <div className="mb-2">
                  <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Password</label>
                  <div className="relative">
                    <input {...register('password')} type={showPw ? 'text' : 'password'} placeholder="••••••••••••"
                      style={{ ...inputStyle(!!errors.password), paddingRight: 40 }} />
                    <button type="button" onClick={() => setShowPw(s => !s)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                      {showPw ? '🙈' : '👁'}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors.password.message}</p>}
                </div>
                <div className="text-right mb-6">
                  <Link to="/forgot-password" className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>Forgot password?</Link>
                </div>
                <button type="submit" disabled={isSubmitting}
                  style={{ width: '100%', background: 'var(--cyan)', color: '#080c12', border: 'none', borderRadius: 8, padding: 12, fontSize: 15, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}>
                  {isSubmitting ? 'Signing in…' : 'Sign in →'}
                </button>
              </form>
            ) : (
              <div>
                <div className="text-center mb-5">
                  <div className="text-5xl mb-2">🔐</div>
                  <p className="font-mono text-xs tracking-widest" style={{ color: 'var(--text-muted)' }}>Enter your authenticator code</p>
                </div>
                <div className="mb-5">
                  <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>6-digit code</label>
                  <input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="123456" maxLength={6}
                    style={{ ...inputStyle(), textAlign: 'center', fontSize: 22, letterSpacing: 6, fontFamily: 'var(--font-mono)' }} />
                </div>
                <button onClick={onTotp} style={{ width: '100%', background: 'var(--cyan)', color: '#080c12', border: 'none', borderRadius: 8, padding: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
                  Verify →
                </button>
                <button onClick={() => setStep('credentials')} style={{ width: '100%', background: 'none', border: 'none', color: 'var(--text-muted)', marginTop: 10, cursor: 'pointer', fontSize: 13 }}>
                  ← Back
                </button>
              </div>
            )}
            <p className="text-center mt-4 text-sm" style={{ color: 'var(--text-muted)' }}>
              No account? <Link to="/register" style={{ color: 'var(--cyan)' }}>Create one</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
