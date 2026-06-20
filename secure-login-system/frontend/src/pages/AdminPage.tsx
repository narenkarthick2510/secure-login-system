import { useEffect, useState } from 'react';
import { adminApi } from '../services/api';

const roleColor = (role: string) => role === 'ADMIN' ? '#7c3aed' : role === 'MODERATOR' ? '#ffb300' : '#00c8ff';
const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
};

export default function AdminPage() {
  const [tab, setTab] = useState<'users' | 'logs'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getUsers(), adminApi.getAuditLogs()])
      .then(([u, l]) => { setUsers(u.data.data.users); setLogs(l.data.data.logs); })
      .finally(() => setLoading(false));
  }, []);

  const toggleActive = async (id: string, isActive: boolean) => {
    await adminApi.updateUser(id, { isActive: !isActive });
    setUsers(u => u.map(x => x.id === id ? { ...x, isActive: !isActive } : x));
  };

  return (
    <div className="fade-in">
      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#7c3aed', textTransform: 'uppercase', marginBottom: 6 }}>Admin Panel</p>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 24 }}>User Management</h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['users', 'logs'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '7px 16px', borderRadius: 7, border: `1px solid ${tab === t ? '#7c3aed' : 'var(--border)'}`,
            background: tab === t ? '#7c3aed18' : 'transparent', color: tab === t ? '#7c3aed' : '#5a7a9a',
            fontFamily: 'IBM Plex Mono', fontSize: 12, cursor: 'pointer', letterSpacing: 1, textTransform: 'uppercase',
          }}>
            {t === 'users' ? 'Users' : 'Audit Logs'}
          </button>
        ))}
      </div>

      {loading ? <p style={{ color: '#5a7a9a' }}>Loading…</p> : tab === 'users' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {users.map(u => (
            <div key={u.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#00c8ff,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>{u.fullName.charAt(0)}</div>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{u.fullName}</p>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#5a7a9a' }}>{u.email}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ background: `${roleColor(u.role)}18`, color: roleColor(u.role), border: `1px solid ${roleColor(u.role)}40`, borderRadius: 4, padding: '2px 8px', fontSize: 11, fontFamily: 'IBM Plex Mono' }}>{u.role}</span>
                {u.emailVerified ? <span style={{ background: '#00e67618', color: '#00e676', border: '1px solid #00e67640', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontFamily: 'IBM Plex Mono' }}>Verified</span> : <span style={{ background: '#ffb30018', color: '#ffb300', border: '1px solid #ffb30040', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontFamily: 'IBM Plex Mono' }}>Unverified</span>}
                {u.twoFactorEnabled && <span style={{ background: '#00c8ff18', color: '#00c8ff', border: '1px solid #00c8ff40', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontFamily: 'IBM Plex Mono' }}>2FA</span>}
                <button onClick={() => toggleActive(u.id, u.isActive)} style={{ background: u.isActive ? '#ff4d6d18' : '#00e67618', border: `1px solid ${u.isActive ? '#ff4d6d40' : '#00e67640'}`, color: u.isActive ? '#ff4d6d' : '#00e676', borderRadius: 7, padding: '6px 14px', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                  {u.isActive ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
          {logs.map(log => (
            <div key={log.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', flexWrap: 'wrap' }}>
              <span style={{ background: log.action.includes('FAIL') || log.action.includes('LOCK') ? '#ff4d6d18' : '#00e67618', color: log.action.includes('FAIL') || log.action.includes('LOCK') ? '#ff4d6d' : '#00e676', border: `1px solid ${log.action.includes('FAIL') ? '#ff4d6d40' : '#00e67640'}`, borderRadius: 4, padding: '2px 8px', fontSize: 11, fontFamily: 'IBM Plex Mono' }}>
                {log.action.split('_')[0]}
              </span>
              <span style={{ fontSize: 13, color: 'var(--text)', flex: 1 }}>{log.action.replace(/_/g, ' ')}</span>
              <span style={{ fontSize: 12, color: '#5a7a9a' }}>{log.user?.fullName || 'Unknown'}</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#3a5068' }}>{log.ipAddress}</span>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#3a5068' }}>{timeAgo(log.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
