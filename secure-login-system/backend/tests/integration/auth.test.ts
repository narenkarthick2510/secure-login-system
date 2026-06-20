import request from 'supertest';
import app from '../../src/index';

// NOTE: These tests require a running PostgreSQL test database.
// Run: DATABASE_URL=... npx prisma migrate dev --name test && npm test

describe('POST /api/auth/register', () => {
  const validUser = {
    fullName: 'Test User',
    username: 'testuser99',
    email: 'testuser99@example.com',
    password: 'StrongPass@2026',
    confirmPassword: 'StrongPass@2026',
  };

  it('returns 201 for valid registration data', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect([201, 409]).toContain(res.status); // 409 if already exists from prior run
  });

  it('returns 422 for missing required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad@bad.com' });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it('rejects a weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...validUser, password: 'weak', confirmPassword: 'weak' });
    expect(res.status).toBe(422);
  });

  it('rejects mismatched passwords', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...validUser, confirmPassword: 'Different@2026' });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/auth/login', () => {
  it('returns 422 for missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(422);
  });

  it('returns 401 for invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ identifier: 'nobody@example.com', password: 'WrongPass@2026' });
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('always returns 200 to prevent email enumeration', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'nonexistent@nowhere.com' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Security headers', () => {
  it('includes Helmet security headers', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
  });
});
