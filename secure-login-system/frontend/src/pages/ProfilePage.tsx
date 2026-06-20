import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../store/auth.store';
import { userApi } from '../services/api';

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [status, setStatus] = useState('');
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({ defaultValues: { fullName: user?.fullName, username: user?.username } });

  const onSubmit = async (data: any) => {
    try {
      const res = await userApi.updateProfile(data);
      setUser({ ...user!, ...res.data.data.user });
      setStatus('Profile updated successfully.');
    } catch (err: any) {
      setStatus(err.response?.data?.message || 'Update failed.');
    }
  };

  const inputStyle = { width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', color: 'var(--text)', fontSize: 14, outline: 'none' };

  return (
    <div className="fade-in">
      <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 2, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Account</p>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text)', marginBottom: 28 }}>Profile</h1>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 28 }}>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 28 }}>
          <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'linear-gradient(135deg, #00c8ff, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 26 }}>
            {user?.fullName.charAt(0)}
          </div>
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>{user?.fullName}</p>
            <p style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#5a7a9a', marginTop: 2 }}>{user?.email}</p>
          </div>
        </div>

        {status && <div style={{ background: '#00c8ff12', border: '1px solid #00c8ff40', borderRadius: 8, padding: '10px 14px', marginBottom: 20, color: '#00c8ff', fontSize: 13 }}>{status}</div>}

        <form onSubmit={handleSubmit(onSubmit)}>
          {[{ name: 'fullName', label: 'Full Name' }, { name: 'username', label: 'Username' }].map(f => (
            <div key={f.name} style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 1.5, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>{f.label}</label>
              <input {...register(f.name as any)} style={inputStyle} />
            </div>
          ))}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontFamily: 'IBM Plex Mono', fontSize: 11, letterSpacing: 1.5, color: '#5a7a9a', textTransform: 'uppercase', marginBottom: 6 }}>Email</label>
            <input value={user?.email} disabled style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} />
          </div>
          <button type="submit" disabled={isSubmitting} style={{ background: '#00c8ff', color: '#080c12', border: 'none', borderRadius: 8, padding: '10px 24px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
