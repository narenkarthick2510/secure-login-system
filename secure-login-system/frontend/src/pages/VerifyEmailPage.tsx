import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../services/api';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const token = params.get('token') || '';

  useEffect(() => {
    if (!token) { setStatus('error'); return; }
    authApi.verifyEmail(token)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [token]);

  return (
    <div className="fade-in" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 40, textAlign: 'center', maxWidth: 400 }}>
        {status === 'loading' && <p style={{ color: '#00c8ff', fontFamily: 'IBM Plex Mono' }}>Verifying…</p>}
        {status === 'success' && (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <p style={{ color: '#00e676', marginBottom: 16 }}>Email verified successfully!</p>
            <Link to="/login" style={{ color: '#00c8ff' }}>Continue to login →</Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>⚠️</div>
            <p style={{ color: '#ff4d6d', marginBottom: 16 }}>Invalid or expired verification link.</p>
            <Link to="/login" style={{ color: '#00c8ff' }}>Back to login</Link>
          </>
        )}
      </div>
    </div>
  );
}
