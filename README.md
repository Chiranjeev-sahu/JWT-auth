# Scribe Refresh Auth Demo

A stripped-down standalone project extracted from Scribe's JWT auth flow.

## What it keeps

- Signup, login, logout, and refresh-token rotation
- HttpOnly access and refresh cookies
- Protected `/api/auth/me` route
- Frontend axios interceptor that automatically refreshes and retries requests
- Minimal MongoDB user model with `name`, `email`, `password`, and `refreshToken`

## Layout

- `backend` - Express, Mongoose, JWT, cookie-based auth
- `frontend` - Vite + React demo UI that exercises the auth flow

## Setup

1. Install dependencies from the repo root.
2. Copy `.env.example` to `.env` at the repo root, or copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
3. Paste the values you want to use for MongoDB, the frontend origin, and the JWT secrets.
4. Run the backend and frontend in separate terminals.

## Env Values

I need these from you if you want me to finalize the env file for your machine:

- `MONGO_URI` for your MongoDB connection string
- `CLIENT_ORIGIN` for the frontend URL you will run locally
- `ACCESS_TOKEN_SECRET` for signing short-lived access tokens
- `REFRESH_TOKEN_SECRET` for signing refresh tokens
- `PORT` only if you want the backend on something other than `3000`
- `VITE_API_URL` only if your frontend should call a different API URL

## Commands

```bash
npm install
npm run dev:backend
npm run dev:frontend
```

## Demo flow

- Sign up or log in from the frontend.
- Wait for the short-lived access cookie to expire.
- Open a protected action again.
- The frontend interceptor calls `/api/auth/refresh`, rotates the session, and retries the request.
