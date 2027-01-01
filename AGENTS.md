# Rent-Gear Agent Guide

## Project overview
RentLocalGear is an India-focused peer-to-peer marketplace for renting listed goods, with user accounts, rentals, payments, chat, and support.
The repository contains a React web client and an Express/MongoDB API.

## Tech stack
- Runtime: Node.js `>=22` (backend); `>=22.22.2` (frontend).
- Frontend: React `^19.2.4`, React Router DOM `^7.18.8`, Vite `^8.4.6`, Tailwind CSS `^3.4.19`, Axios `^1.22.0`, Vitest `^5.1.2`.
- Backend: Express `^4.22.3`, Mongoose `^9.14.2`, Jest `^29.7.0`; MongoDB, Socket.IO, Firebase Admin, Razorpay, Cloudinary, and Bull/Redis integrations.
- Use versions declared in the relevant `package.json`; the root package has no app scripts.

## Commands
Install dependencies from the repository root:

```sh
npm --prefix backend install
npm --prefix frontend install
```

Backend (`backend/`):

```sh
npm run dev
npm start
npm test
```

Frontend (`frontend/`):

```sh
npm start
npm run build
npm test
```

There is no declared lint or format script, nor a backend build script. Frontend `npm start` runs Vite; `npm test` runs Vitest once.

## Key folders
- `backend/src/config/`: database, logging, queues, Redis, Firebase, Cloudinary, and sockets.
- `backend/src/{controllers,middleware,models,routes,services,utils}/`: API implementation by responsibility.
- `backend/src/tests/`: Jest suites and test setup.
- `frontend/src/components/`: shared UI; `pages/`: route-level screens.
- `frontend/src/{config,context,hooks,services,utils}/`: client setup, shared state, hooks, API calls, and helpers.
- `frontend/public/`: static assets and messaging worker; `frontend/scripts/`: service-worker build/start injection.

## Code conventions
- Backend uses CommonJS and `'use strict'`; frontend uses ES modules and React components/hooks in `.js` files.
- Backend routes mount under `/api/v1`. Controllers generally return the shared `sendSuccess` response envelope and pass caught failures to `next`; use `AppError` and the global error middleware for API errors.
- Frontend API modules use the shared Axios `apiService` and endpoint constants, and return `response.data`. Keep API calls in `src/services/`.
- Frontend state uses React hooks and shared Auth/Cart contexts; routes use React Router. Follow the existing component and context patterns.
- Styling primarily uses Tailwind utility classes, with shared styles in `src/index.css` and component styles where already established.
- Backend tests use Jest and MongoDB test setup; frontend tests use Vitest, jsdom, and Testing Library.

## Environment variables
Names below are read by runtime code. Set backend values in `backend/.env` and frontend values in `frontend/.env`; never put values or credentials in this guide.

| App | Variable | Purpose |
|---|---|---|
| Backend | `NODE_ENV`, `PORT` | Runtime mode and HTTP port. |
| Backend | `MONGODB_URI` | MongoDB connection. |
| Backend | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Sign access and refresh tokens. |
| Backend | `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | Token lifetimes. |
| Backend | `BCRYPT_SALT_ROUNDS` | Password hash work factor. |
| Backend | `FRONTEND_URL` | Allowed client origin and email links. |
| Backend | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payment gateway and webhook verification. |
| Backend | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image hosting. |
| Backend | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `FROM_EMAIL`, `FROM_NAME` | Email transport and sender. |
| Backend | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | SMS/phone OTP delivery. |
| Backend | `REDIS_URL` | Redis-backed queues and socket adapter. |
| Backend | `OTP_EXPIRY_MINUTES` | OTP validity period. |
| Backend | `PLATFORM_COMMISSION_RATE`, `ESCROW_AUTO_RELEASE_DAYS` | Platform fee and escrow release timing. |
| Backend | `FIREBASE_SERVICE_ACCOUNT_PATH`, `FIREBASE_SERVICE_ACCOUNT` | Firebase Admin credentials (file path or JSON). |
| Backend | `SEED_USER_PASSWORD` | Local seed account password. |
| Backend | `USE_MOCK_DB` | Test setup switch for skipping database operations. |
| Frontend | `REACT_APP_API_URL` | API base URL. |
| Frontend | `REACT_APP_FIREBASE_API_KEY`, `REACT_APP_FIREBASE_AUTH_DOMAIN`, `REACT_APP_FIREBASE_PROJECT_ID`, `REACT_APP_FIREBASE_STORAGE_BUCKET`, `REACT_APP_FIREBASE_MESSAGING_SENDER_ID`, `REACT_APP_FIREBASE_APP_ID` | Firebase web app configuration. |
| Frontend | `REACT_APP_FIREBASE_VAPID_KEY` | Firebase web push notifications. |

## Testing and verification
- Run the relevant app's `npm test` for changes covered by tests; run both test suites for cross-app changes.
- Run `npm run build` from `frontend/` for client production-build verification.
- Backend Jest setup tries `mongodb-memory-server` and falls back to model mocks if unavailable; never point tests at a production database.
- No lint command is configured. Do not claim lint passed unless a project lint command is added.

## Gotchas
- The frontend is Vite/Vitest, although `frontend/README.md` still describes Create React App. The root README also has stale dependency/version details; manifests and actual scripts are authoritative.
- The root package does not orchestrate frontend/backend commands. Run commands from the named app directory.
- Backend `.env.example` uses `EMAIL_FROM`, but email code reads `FROM_EMAIL` and `FROM_NAME`. Frontend `.env.example` lists `REACT_APP_APP_NAME`, but Vite does not expose it in its configured client variables. **Open question:** which example values should be reconciled with runtime configuration?
- Git history is shallow in this checkout; only one commit is available to inspect, so broader historical conventions are unconfirmed.

## Boundaries
### Always do
- Follow existing patterns and keep changes small.
- Run lint and tests before finishing; if no lint command exists, run the relevant available tests and build instead.

### Ask first
- Adding dependencies.
- Changing database schemas or API contracts.
- Deleting files.
- Large refactors.

### Never do
- Commit secrets or `.env` files.
- Edit `node_modules` or build output.
- Disable tests to make them pass.
- Force-push.
