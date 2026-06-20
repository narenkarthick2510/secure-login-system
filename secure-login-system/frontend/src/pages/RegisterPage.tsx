import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { registerSchema, RegisterForm } from '../../utils/validation';
import { authApi } from '../../services/api';
import { getPasswordStrength } from '../../utils/passwordStrength';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [apiError, setApiError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPw, setShowPw] = useState(false);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });
  const pw = watch('password', '');
  const strength = getPasswordStrength(pw);

  const onSubmit = async (data: RegisterForm) => {
    setApiError('');
    try {
      await authApi.register(data);
      setSuccess('Account created! Check your email to verify your address.');
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="fade-in min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>
        <div className="text-center mb-8">
          <p className="font-mono text-xs tracking-widest mb-2" style={{ color: 'var(--cyan)' }}>SECURE LOGIN SYSTEM</p>
          <h1 className="text-3xl font-bold" style={{ color: 'var(--text)' }}>Create account</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>Passwords hashed with Argon2id · OWASP compliant</p>
        </div>

        {success ? (
          <div style={{ background: '#00e67612', border: '1px solid #00e67640', borderRadius: 12, padding: 24, textAlign: 'center' }}>
            <div className="text-4xl mb-3">📬</div>
            <p style={{ color: 'var(--green)' }}>{success}</p>
            <Link to="/login" className="inline-block mt-4 text-sm" style={{ color: 'var(--cyan)' }}>Sign in →</Link>
          </div>
        ) : (
          <div style={{ background: 'var(--surface)', border: '1px solid #00c8ff40', borderRadius: 12, padding: 28, boxShadow: '0 0 30px rgba(0,200,255,0.06)' }}>
            {apiError && (
              <div style={{ background: '#ff4d6d12', border: '1px solid #ff4d6d40', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: 'var(--red)', fontSize: 13 }}>
                ⚠ {apiError}
              </div>
            )}
            <form onSubmit={handleSubmit(onSubmit)}>
              {([
                { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Bruce Wayne' },
                { name: 'username', label: 'Username', type: 'text', placeholder: 'batman' },
                { name: 'email', label: 'Email', type: 'email', placeholder: 'bruce@wayne.com' },
              ] as const).map(f => (
                <div key={f.name} className="mb-4">
                  <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>{f.label}</label>
                  <input {...register(f.name)} type={f.type} placeholder={f.placeholder}
                    style={{ width: '100%', background: 'var(--bg)', border: `1px solid ${errors[f.name] ? 'var(--red)' : 'var(--border)'}`, borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' }} />
                  {errors[f.name] && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors[f.name]?.message}</p>}
                </div>
              ))}

              <div className="mb-2">
                <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Password</label>
                <div className="relative">
                  <input {...register('password')} type={showPw ? 'text' : 'password'} placeholder="StrongPass@2026"
                    style={{ width: '100%', background: 'var(--bg)', border: `1px solid ${errors.password ? 'var(--red)' : 'var(--border)'}`, borderRadius: 8, padding: '10px 40px 10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' }} />
                  <button type="button" onClick={() => setShowPw(s => !s)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                    {showPw ? '🙈' : '👁'}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors.password.message}</p>}
              </div>

              {pw && (
                <div className="mb-4">
                  <div className="flex gap-1 mb-1">
                    {[1,2,3,4,5].map(i => (
                      <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= strength.score ? strength.color : 'var(--border)', transition: 'background 0.3s' }} />
                    ))}
                  </div>
                  <span className="font-mono text-xs" style={{ color: strength.color }}>{strength.label}</span>
                </div>
              )}

              <div className="mb-6">
                <label className="block font-mono text-xs tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Confirm Password</label>
                <input {...register('confirmPassword')} type="password" placeholder="Repeat password"
                  style={{ width: '100%', background: 'var(--bg)', border: `1px solid ${errors.confirmPassword ? 'var(--red)' : 'var(--border)'}`, borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' }} />
                {errors.confirmPassword && <p className="mt-1 text-xs font-mono" style={{ color: 'var(--red)' }}>⚠ {errors.confirmPassword.message}</p>}
              </div>

              <button type="submit" disabled={isSubmitting} style={{ width: '100%', background: isSubmitting ? 'var(--cyan)80' : 'var(--cyan)', color: '#080c12', border: 'none', borderRadius: 8, padding: '12px', fontSize: 15, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}>
                {isSubmitting ? 'Creating account…' : 'Create account →'}
              </button>
            </form>
            <p className="text-center mt-4 text-sm" style={{ color: 'var(--text-muted)' }}>
              Already have an account? <Link to="/login" style={{ color: 'var(--cyan)' }}>Sign in</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
