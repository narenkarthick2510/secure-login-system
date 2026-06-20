// DashboardPage.tsx
import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/auth.store';
import { adminApi } from '../services/api';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      adminApi.getSecurityReports().then(r => setStats(r.data.data)).catch(() => {});
    }
  }, [user]);

  const cards = stats ? [
    { label: 'Total Users', value: stats.totalUsers, color: '#00c8ff' },
    { label: 'Active Sessions', value: stats.activeSessions, color: '#00e676' },
    { label: 'Failed Logins (24h)', value: stats.failedLoginsLast24h, color: '#ffb300' },
    { label: '2FA Adoption', value: `${stats.twoFAAdoptionRate}%`, color: '#7c3aed' },
  ] : [];

  return (
    <div className="fade-in">
      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Overview</p>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 28 }}>Welcome back, {user?.fullName.split(' ')[0]}</h1>

      {cards.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px,1fr))', gap: 16, marginBottom: 28 }}>
          {cards.map(c => (
            <div key={c.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 10, letterSpacing: 2, color: c.color, textTransform: 'uppercase', marginBottom: 8 }}>{c.label}</p>
              <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 30, fontWeight: 600, color: c.color }}>{c.value}</p>
            </div>
          ))}
        </div>
      )}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
        <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 16 }}>Security Status</p>
        {[
          { label: 'Email Verified', ok: user?.emailVerified },
          { label: 'Two-Factor Auth', ok: user?.twoFactorEnabled },
          { label: 'Account Active', ok: true },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{item.label}</span>
            <span style={{ background: item.ok ? '#00e67618' : '#ffb30018', color: item.ok ? '#00e676' : '#ffb300', border: `1px solid ${item.ok ? '#00e67640' : '#ffb30040'}`, borderRadius: 4, padding: '2px 10px', fontSize: 11, fontFamily: 'IBM Plex Mono' }}>
              {item.ok ? '✓ OK' : '⚠ OFF'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
