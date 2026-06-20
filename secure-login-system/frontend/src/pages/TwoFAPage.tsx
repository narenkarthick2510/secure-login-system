import { useState, useEffect } from 'react';
import { twoFAApi } from '../services/api';
import { useAuthStore } from '../store/auth.store';

export default function TwoFAPage() {
  const { user, setUser } = useAuthStore();
  const [step, setStep] = useState<'off' | 'setup' | 'enabled'>('off');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [status, setStatus] = useState<{ type: string; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.twoFactorEnabled) setStep('enabled');
  }, [user]);

  const startSetup = async () => {
    setLoading(true);
    try {
      const res = await twoFAApi.setup();
      setQrCode(res.data.data.qrCode);
      setSecret(res.data.data.secret);
      setStep('setup');
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || 'Failed to start 2FA setup.' });
    } finally {
      setLoading(false);
    }
  };

  const confirmEnable = async () => {
    setLoading(true);
    try {
      const res = await twoFAApi.verify(code);
      setBackupCodes(res.data.data.backupCodes);
      setStep('enabled');
      setUser({ ...user!, twoFactorEnabled: true });
      setStatus({ type: 'success', message: '2FA enabled successfully!' });
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || 'Invalid code.' });
    } finally {
      setLoading(false);
    }
  };

  const disable = async () => {
    if (!code) { setStatus({ type: 'error', message: 'Enter your current 2FA code to disable.' }); return; }
    setLoading(true);
    try {
      await twoFAApi.disable(code);
      setStep('off');
      setUser({ ...user!, twoFactorEnabled: false });
      setStatus({ type: 'warning', message: '2FA disabled.' });
      setCode('');
    } catch (err: any) {
      setStatus({ type: 'error', message: err.response?.data?.message || 'Invalid code.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Account Security</p>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 28 }}>Two-Factor Authentication</h1>

      {status && (
        <div style={{ background: status.type === 'success' ? '#00e67612' : status.type === 'warning' ? '#ffb30012' : '#ff4d6d12', border: `1px solid ${status.type === 'success' ? '#00e67640' : status.type === 'warning' ? '#ffb30040' : '#ff4d6d40'}`, borderRadius: 8, padding: '10px 14px', marginBottom: 20, color: status.type === 'success' ? '#00e676' : status.type === 'warning' ? '#ffb300' : '#ff4d6d', fontSize: 13 }}>
          {status.message}
        </div>
      )}

      {step === 'off' && (
        <div style={{ background: 'var(--surface)', border: '1px solid #00c8ff40', borderRadius: 12, padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
          <h3 style={{ color: 'var(--text)', fontWeight: 600, marginBottom: 8 }}>Enable TOTP Authentication</h3>
          <p style={{ color: '#5a7a9a', fontSize: 13, maxWidth: 360, margin: '0 auto 20px' }}>Use Google Authenticator, Authy, or any TOTP app for an extra layer of security.</p>
          <button onClick={startSetup} disabled={loading} style={{ background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 28px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            {loading ? 'Loading…' : 'Enable 2FA →'}
          </button>
        </div>
      )}

      {step === 'setup' && (
        <div style={{ background: 'var(--surface)', border: '1px solid #00c8ff40', borderRadius: 12, padding: 28 }}>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <div>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 10 }}>Scan QR Code</p>
              <div style={{ background: 'var(--bg)', borderRadius: 8, padding: 8, border: '1px solid var(--border)' }}>
                <img src={qrCode} alt="QR Code" style={{ width: 180, height: 180, display: 'block' }} />
              </div>
              <p style={{ marginTop: 8, fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#3a5068' }}>Secret: {secret}</p>
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 10 }}>Verification Code</p>
              <input value={code} onChange={e => setCode(e.target.value)} placeholder="123456" maxLength={6}
                style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, marginBottom: 14, outline: 'none' }} />
              <button onClick={confirmEnable} disabled={loading} style={{ width: '100%', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 8, padding: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                {loading ? 'Verifying…' : 'Confirm & Enable'}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'enabled' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: '#00e67608', border: '1px solid #00e67640', borderRadius: 12, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: '#00e676', fontWeight: 600, marginBottom: 4 }}>✓ 2FA is active</p>
              <p style={{ color: '#5a7a9a', fontSize: 13 }}>Your account is protected with TOTP authentication.</p>
            </div>
          </div>

          {backupCodes.length > 0 && (
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Backup Codes</p>
              <p style={{ color: '#5a7a9a', fontSize: 13, marginBottom: 14 }}>Store these somewhere safe. Each works once.</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {backupCodes.map(c => (
                  <div key={c} style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, color: '#00c8ff', background: 'var(--bg)', padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)', textAlign: 'center' }}>{c}</div>
                ))}
              </div>
            </div>
          )}

          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 10 }}>Disable 2FA</p>
            <input value={code} onChange={e => setCode(e.target.value)} placeholder="Enter current code" maxLength={6}
              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, marginBottom: 14, outline: 'none' }} />
            <button onClick={disable} disabled={loading} style={{ background: '#ff4d6d', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              Disable 2FA
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
