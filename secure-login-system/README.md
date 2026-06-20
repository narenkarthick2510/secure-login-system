# 🔐 Secure Login System

A production-grade, full-stack authentication platform built with modern security best practices, following OWASP guidelines.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Hook Form, Zod |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT (access + refresh), HttpOnly cookies, TOTP 2FA |
| Hashing | Argon2id |
| Security | Helmet, CORS, rate limiting, express-validator |
| Testing | Jest, Supertest |
| DevOps | Docker, Docker Compose, Nginx, GitHub Actions |

## Features

- ✅ Registration with strength-scored password validation
- ✅ Secure login (email or username) with account lockout after 5 failed attempts
- ✅ JWT access (15m) + refresh (7d) tokens in HttpOnly, SameSite=strict cookies
- ✅ Email verification (single-use, 24h expiry)
- ✅ Password reset (single-use, 15m expiry)
- ✅ TOTP-based 2FA with QR code + 10 backup codes
- ✅ Session management — view & terminate individual sessions or all devices
- ✅ Password history (last 5 passwords cannot be reused)
- ✅ Role-based access control (ADMIN / MODERATOR / USER)
- ✅ Full audit logging of security-relevant events
- ✅ Admin dashboard — user management, audit logs, security reports

## Quick Start (Docker — recommended)

```bash
cp backend/.env.example backend/.env   # edit with your SMTP credentials
docker compose up --build
```

- Frontend: http://localhost
- Backend health check: http://localhost:5000/health

## Manual Setup

### Backend

```bash
cd backend
cp .env.example .env       # fill in DATABASE_URL, JWT secrets, SMTP creds
npm install
npx prisma migrate dev     # creates schema
npm run dev                # http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                # http://localhost:3000
```

## Testing

```bash
cd backend
npm test                   # unit + integration + security tests, 90%+ target coverage
```

## Project Structure

```
secure-login-system/
├── backend/
│   ├── src/
│   │   ├── controllers/    # auth, 2FA, user, admin logic
│   │   ├── routes/         # Express route definitions
│   │   ├── middleware/     # auth guard, rate limiting, validation
│   │   ├── services/       # email, audit logging
│   │   ├── utils/          # JWT, password hashing, tokens
│   │   ├── config/         # env config, Prisma client
│   │   └── prisma/schema.prisma
│   └── tests/{unit,integration,security}/
├── frontend/
│   └── src/
│       ├── pages/          # Login, Register, Dashboard, Admin, etc.
│       ├── components/layout/
│       ├── services/api.ts
│       ├── store/auth.store.ts (Zustand)
│       └── utils/validation.ts (Zod schemas)
├── docker-compose.yml
└── .github/workflows/ci-cd.yml
```

## Security Notes

- Passwords are hashed with **Argon2id** (memory cost 64MB, never plaintext)
- All cookies are `HttpOnly`, `SameSite=Strict`, and `Secure` in production
- CSP, HSTS, X-Frame-Options, and other headers set via Helmet
- Account lockout: 5 failed attempts → 15-minute lock
- Password reset/verification tokens are single-use with short expiries
- Forgot-password endpoint always returns 200 to prevent email enumeration
- See `backend/.env.example` for all required secrets — **rotate every secret before deploying to production.**

## License

MIT — built for educational and portfolio purposes.
