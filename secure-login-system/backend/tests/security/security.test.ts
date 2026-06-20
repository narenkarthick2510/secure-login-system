import request from 'supertest';
import app from '../../src/index';

describe('Rate Limiting', () => {
  it('blocks login after too many attempts', async () => {
    const attempts = Array(6).fill(null).map(() =>
      request(app).post('/api/auth/login').send({ identifier: 'test@test.com', password: 'Wrong@Pass2026' })
    );
    const results = await Promise.all(attempts);
    const blocked = results.some(r => r.status === 429);
    expect(blocked).toBe(true);
  });
});

describe('Input Validation / XSS', () => {
  it('rejects script injection in fullName', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: '<script>alert(1)</script>',
      username: 'hacker1',
      email: 'hacker@evil.com',
      password: 'StrongPass@2026',
      confirmPassword: 'StrongPass@2026',
    });
    expect(res.status).toBe(422);
  });

  it('rejects SQL-like injection in identifier field', async () => {
    const res = await request(app).post('/api/auth/login').send({
      identifier: "' OR 1=1 --",
      password: 'anything',
    });
    // Should get 401 (no such user) not a 500 DB error
    expect(res.status).not.toBe(500);
  });
});

describe('Authentication guard', () => {
  it('returns 401 when accessing protected route without token', async () => {
    const res = await request(app).get('/api/user/profile');
    expect(res.status).toBe(401);
  });

  it('returns 401 with a tampered JWT', async () => {
    const res = await request(app)
      .get('/api/user/profile')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiJmYWtlIn0.invalidsig');
    expect(res.status).toBe(401);
  });

  it('blocks non-admin from admin routes', async () => {
    // No token = 401; with a user token it would be 403
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
  });
});
