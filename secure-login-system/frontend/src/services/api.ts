import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Refresh token interceptor
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        await api.post('/auth/refresh');
        return api(original);
      } catch {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data: object) => api.post('/auth/register', data),
  login: (data: object) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  refresh: () => api.post('/auth/refresh'),
  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: object) => api.post('/auth/reset-password', data),
};

export const userApi = {
  getProfile: () => api.get('/user/profile'),
  updateProfile: (data: object) => api.put('/user/profile', data),
  changePassword: (data: object) => api.put('/user/password', data),
  getSessions: () => api.get('/user/sessions'),
  terminateSession: (id: string) => api.delete(`/user/sessions/${id}`),
};

export const twoFAApi = {
  getStatus: () => api.get('/2fa/status'),
  setup: () => api.post('/2fa/setup'),
  verify: (token: string) => api.post('/2fa/verify', { token }),
  disable: (token: string) => api.post('/2fa/disable', { token }),
};

export const adminApi = {
  getUsers: (page = 1) => api.get(`/admin/users?page=${page}`),
  updateUser: (id: string, data: object) => api.put(`/admin/users/${id}`, data),
  getAuditLogs: (page = 1) => api.get(`/admin/audit-logs?page=${page}`),
  getSecurityReports: () => api.get('/admin/security-reports'),
};

export default api;
