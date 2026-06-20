import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { authApi } from '../../services/api';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '⬡' },
  { to: '/profile', label: 'Profile', icon: '◎' },
  { to: '/sessions', label: 'Sessions', icon: '⬡' },
  { to: '/security', label: 'Security', icon: '◈' },
  { to: '/2fa', label: 'Two-Factor Auth', icon: '◉' },
];

const roleColor = (role: string) => role === 'ADMIN' ? '#7c3aed' : role === 'MODERATOR' ? '#ffb300' : '#00c8ff';

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await authApi.logout().catch(() => {});
    logout();
    navigate('/login');
  };

  const isAdminOrMod = user?.role === 'ADMIN' || user?.role === 'MODERATOR';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside style={{ width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', flexShrink: 0 }}>
        <div style={{ padding: '24px 20px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 13, fontWeight: 600, color: 'var(--cyan)', letterSpacing: 1 }}>SECURE LOGIN</div>
          <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 9, color: '#3a5068', letterSpacing: 2, marginTop: 2 }}>v2.0 — AUTHENTICATED</div>
        </div>

        <nav style={{ flex: 1, padding: '12px 10px' }}>
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 7,
              textDecoration: 'none', marginBottom: 2, transition: 'all 0.15s',
              background: isActive ? 'rgba(0,200,255,0.08)' : 'transparent',
              color: isActive ? 'var(--cyan)' : 'var(--text-muted)',
              fontFamily: 'Inter', fontSize: 13, fontWeight: isActive ? 600 : 400,
            })}>
              <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14 }}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          {isAdminOrMod && (
            <>
              <div style={{ borderTop: '1px solid var(--border)', margin: '8px 0' }} />
              <NavLink to="/admin" style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 7,
                textDecoration: 'none', transition: 'all 0.15s',
                background: isActive ? 'rgba(124,58,237,0.1)' : 'transparent',
                color: isActive ? '#7c3aed' : 'var(--text-muted)',
                fontFamily: 'Inter', fontSize: 13, fontWeight: 400,
              })}>
                <span style={{ fontFamily: 'IBM Plex Mono', fontSize: 14 }}>◈</span>
                Admin Panel
              </NavLink>
            </>
          )}
        </nav>

        <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg, #00c8ff, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
              {user?.fullName.charAt(0)}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.fullName}</div>
              <span style={{ background: `${roleColor(user?.role || '')}18`, color: roleColor(user?.role || ''), border: `1px solid ${roleColor(user?.role || '')}40`, borderRadius: 4, padding: '1px 7px', fontSize: 10, fontFamily: 'IBM Plex Mono' }}>
                {user?.role}
              </span>
            </div>
          </div>
          <button onClick={handleLogout} style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 7, padding: '7px 0', color: 'var(--text-muted)', fontFamily: 'Inter', fontSize: 12, cursor: 'pointer' }}>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, padding: '36px 40px', overflowY: 'auto', maxWidth: 900 }}>
        <Outlet />
      </main>
    </div>
  );
}
