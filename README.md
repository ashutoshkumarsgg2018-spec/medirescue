# MediRescue AI — Module 1: Authentication & Role-Based Access

This module provides a working starter implementation of patient registration, login, logout, session restoration and protected dashboard access.

## Included
- React + Vite authentication UI (register, login, dashboard)
- Express authentication API
- MongoDB `User` model with password hashing using bcrypt
- JWT stored in an HttpOnly cookie
- Authentication middleware (`protect`)
- Role authorization middleware (`authorize`)
- Roles: `patient`, `driver`, `dispatcher`, `admin`
- Public registration is deliberately restricted to the `patient` role. This prevents someone from selecting `admin` or `dispatcher` in the browser and granting themselves elevated privileges.
- Rate limiting on registration and login

## Requirements
- Node.js 20 or later
- MongoDB running locally, or a MongoDB connection string

## 1. Start the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`, then set a strong random `JWT_SECRET` (at least 32 characters) and your MongoDB URI.

```bash
npm run dev
```

Backend runs at `http://localhost:5000` by default.

Health check: `GET http://localhost:5000/api/health`

## 2. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env`, if needed. Then run:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173` by default.

## 3. Create the first administrator

Do not create administrators through the public registration form. Add these values to `backend/.env`:

```env
ADMIN_NAME=Platform Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Use_A_Strong_Unique_Password_123!
```

Then run:

```bash
cd backend
npm run create-admin
```

Remove the temporary `ADMIN_PASSWORD` value from the environment after provisioning. The admin can then log in through the same login page. Driver and dispatcher accounts should also be provisioned through a trusted admin workflow; that workflow belongs to the later driver/dispatch modules.

## API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Backend health check |
| POST | `/api/auth/register` | Public | Register a patient account |
| POST | `/api/auth/login` | Public | Log in |
| POST | `/api/auth/logout` | Authenticated | Log out and invalidate existing tokens for the account |
| GET | `/api/auth/me` | Authenticated | Return current user |

### Example registration body

```json
{
  "name": "Sample Patient",
  "email": "patient@example.com",
  "phone": "9876543210",
  "password": "StrongPassword123!"
}
```

### Example login body

```json
{
  "email": "patient@example.com",
  "password": "StrongPassword123!"
}
```

The API sets an HttpOnly authentication cookie. The frontend uses `credentials: 'include'` so the browser sends the cookie with API requests.

## Role authorization example

Use the middleware on future protected routes:

```js
const { protect, authorize } = require('../middleware/auth');
router.get('/dispatch/queue', protect, authorize('dispatcher', 'admin'), getDispatchQueue);
```

## Security notes before production
- Use HTTPS in production. The cookie's `secure` flag is enabled when `NODE_ENV=production`.
- Use a strong, unique JWT secret and keep `.env` out of Git.
- Configure an explicit trusted frontend origin in `CLIENT_URL`.
- Add CSRF protection before relying on cookie-authenticated state-changing endpoints in production, especially if frontend and API are deployed on different sites.
- Add phone OTP verification, account recovery, audit logging and stronger operational controls before real ambulance operations.
- This is an authentication module, not an operational emergency service. Do not use it to dispatch real ambulances without the remaining safety, verification and operational modules.

## Scope boundary
This is **Module 1 only**. It does not yet implement driver/vehicle registration, ambulance booking, allocation, GPS tracking, dispatcher operations, hospital discovery or AI emergency assistance.
