import { useEffect, useState } from 'react';
import { userApi } from '../services/api';
import { Session } from '../types';

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
};

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userApi.getSessions().then(r => setSessions(r.data.data.sessions)).finally(() => setLoading(false));
  }, []);

  const terminate = async (id: string) => {
    await userApi.terminateSession(id);
    setSessions(s => s.filter(x => x.id !== id));
  };

  return (
    <div className="fade-in">
      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Security</p>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 28 }}>Active Sessions</h1>

      {loading ? <p style={{ color: '#5a7a9a' }}>Loading…</p> : sessions.length === 0 ? (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 40, textAlign: 'center', color: '#5a7a9a' }}>No active sessions found.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sessions.map(s => (
            <div key={s.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <span style={{ fontSize: 28 }}>{s.userAgent?.includes('Mobile') ? '📱' : '💻'}</span>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>{s.userAgent}</p>
                  <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, color: '#5a7a9a' }}>{s.ipAddress} · Started {timeAgo(s.createdAt)}</p>
                </div>
              </div>
              <button onClick={() => terminate(s.id)} style={{ background: '#ff4d6d18', border: '1px solid #ff4d6d40', color: '#ff4d6d', borderRadius: 7, padding: '7px 16px', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                Terminate
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
