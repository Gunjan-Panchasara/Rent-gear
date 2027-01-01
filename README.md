# RentLocalGear 🛠️

India's trusted peer-to-peer (P2P) rental marketplace connecting owners and renters for tools, electronics, vehicles, furniture, and more.

---

## Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [API Overview](#api-overview)
- [Testing Checklist](#testing-checklist)

---

## Features
- 📦 **List & Browse Items** — Post items for rent, search by category, location, condition, price; estimate pricing and check availability
- 🔐 **Auth System** — Register, login, email verification, phone OTP, JWT access + refresh tokens; role-based access (user / support / admin)
- 📅 **Rental Workflow** — Create request → Owner accept/reject → Escrow payment → Pickup (with photos) → Return (with photos) → Release funds; damage reporting
- 💰 **Escrow Payments** — Razorpay-integrated escrow with 15-minute cancellation window, refunds, and auto-release; Razorpay webhook support
- 🛒 **Cart** — Add individual items or bundles to a cart with rental dates and insurance options before checkout
- 📦 **Bundles** — Owners or the platform can group items into discounted bundles (up to 50 % off)
- 🗂️ **Categories** — Browse items filtered by platform-defined categories
- 💬 **Real-time Chat** — Socket.io-powered in-rental messaging between owner and renter; message search and delete
- ⭐ **Reviews** — Owners review renters, renters review owners and items; duplicate reviews blocked
- 🛡️ **Insurance** — Optional per-rental insurance add-on; damage/loss/theft claim lifecycle (submitted → reviewed → settled)
- 🔔 **Notifications** — In-app notification centre with unread count; Firebase Cloud Messaging (FCM) push notifications
- 🎫 **Support Tickets** — Dispute, damage claim, and general support tickets with threaded messages; admin resolution workflow
- 👤 **Trust Scores & Profiles** — Dynamic trust scoring, response-time tracking, wishlist, and multiple saved addresses per user

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Tailwind CSS, Axios, React Router v6, Socket.io Client, Firebase SDK, react-hot-toast, @heroicons/react |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Payments | Razorpay |
| File Upload | Cloudinary (Multer middleware) |
| Real-time | Socket.io |
| Push Notifications | Firebase Admin SDK (FCM) |
| Queue | Bull (Redis / ioredis) — falls back to in-memory stub without Redis |
| Email | Nodemailer |
| SMS | Firebase Cloud Messaging (FCM) |
| Logging | Winston + winston-daily-rotate-file |

---

## Project Structure

```
Rent-gear/
├── backend/
│   ├── src/
│   │   ├── config/         # DB, logger, queues, Redis, Firebase Admin, socket
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, error, rate-limit, validation, image upload
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Email, SMS, OTP
│   │   ├── utils/          # Pricing, tokens, response helpers
│   │   └── tests/          # Jest test suites
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/     # Shared UI components
    │   ├── config/         # Firebase client config
    │   ├── context/        # AuthContext
    │   ├── hooks/          # Custom React hooks (e.g. useAddToCart)
    │   ├── pages/          # Route-level pages
    │   ├── services/       # Axios API clients
    │   └── utils/          # Constants, helpers
    ├── .env.example
    └── package.json
```

---

## Getting Started

### Prerequisites
- Node.js ≥ 22.22.2
- MongoDB (local or Atlas)
- (Optional) Redis for Bull queues
- (Optional) Razorpay account for payments
- (Optional) Cloudinary account for image uploads
- (Optional) Nodemailer / SMTP credentials for emails
- (Optional) Twilio account for SMS / phone OTP
- (Optional) Firebase project for push notifications (FCM)

### Installation

```bash
# Clone the repo
git clone https://github.com/Gunjan-Panchasara/Rent-gear.git
cd Rent-gear

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

---

## Environment Variables

### Backend — `backend/.env`

Copy `backend/.env.example` to `backend/.env` and fill in the values.

```env
NODE_ENV=development
PORT=5000

# MongoDB
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?appName=<appName>

# JWT
JWT_ACCESS_SECRET=your_access_token_secret_min_32_chars
JWT_REFRESH_SECRET=your_refresh_token_secret_min_32_chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Bcrypt
BCRYPT_SALT_ROUNDS=12

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000

# Razorpay (optional — payment gateway)
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Cloudinary (optional — image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
FROM_EMAIL=noreply@rentgear.com
FROM_NAME=RentGear

# Twilio (optional — SMS / phone OTP)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Redis (optional — Bull queues; falls back to in-memory stub)
REDIS_URL=redis://localhost:6379

# OTP
OTP_EXPIRY_MINUTES=10

# Escrow
ESCROW_AUTO_RELEASE_DAYS=7

# Platform fee (default 10%)
PLATFORM_COMMISSION_RATE=0.10

# Firebase Admin SDK (optional — FCM push notifications)
# Download the JSON key from Firebase Console → Project Settings → Service Accounts
FIREBASE_SERVICE_ACCOUNT_PATH=firebase-service-account.json
# OR paste the full JSON as a single-line string:
# FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}
```

### Frontend — `frontend/.env`

Copy `frontend/.env.example` to `frontend/.env` and fill in the values.

```env
REACT_APP_API_URL=http://localhost:5000/api/v1
REACT_APP_APP_NAME=RentGear

# Firebase Web app (optional — FCM push notifications)
# Firebase Console → Project Settings → General → Your apps
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
# Cloud Messaging → Web Push certificates → Key pair
REACT_APP_FIREBASE_VAPID_KEY=your_vapid_key
```

---

## Running the Application

The optional local seed script requires `SEED_USER_PASSWORD` and refuses to run in production.

```bash
# Start backend (from /backend)
npm run dev          # Uses nodemon for hot-reload
# or
npm start            # Production

# Run backend tests (from /backend)
npm test             # Jest with coverage (target: 80%)

# Start frontend (from /frontend)
npm start            # Starts the Vite dev server on http://localhost:3000
npm run build        # Production build
```

---

## API Overview

| Domain | Base Path | Key Endpoints |
|--------|-----------|---------------|
| Auth | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /logout`, `POST /refresh-token`, `GET /verify-email/:token`, `POST /forgot-password`, `POST /reset-password/:token`, `POST /change-password`, `POST /send-otp`, `POST /verify-otp` |
| Items | `/api/v1/items` | `GET /`, `GET /search`, `GET /estimate-price`, `GET /category/:category`, `GET /owner/dashboard-stats`, `GET /owner/:ownerId`, `GET /:id`, `GET /:id/availability`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/images`, `DELETE /:id/images/:imageId`, `POST /:id/mark-unavailable` |
| Categories | `/api/v1/categories` | `GET /` |
| Rentals | `/api/v1/rentals` | `GET /`, `POST /`, `GET /owner/my-rentals`, `GET /renter/my-rentals`, `GET /:id`, `POST /:id/owner-accept`, `POST /:id/owner-reject`, `POST /:id/cancel`, `GET /:id/cancellation-window-status`, `POST /:id/upload-pickup-photos`, `POST /:id/item-picked-up`, `POST /:id/upload-return-photos`, `POST /:id/item-returned`, `POST /:id/report-damage` |
| Payments | `/api/v1/payments` | `POST /webhook`, `POST /create-order`, `POST /verify-payment`, `GET /owner/payouts`, `GET /:rentalId`, `POST /:rentalId/confirm-payment`, `POST /:rentalId/refund`, `POST /:rentalId/release-escrow` |
| Cart | `/api/v1/cart` | `GET /`, `POST /`, `PATCH /:cartItemId`, `DELETE /:cartItemId`, `DELETE /clear` |
| Bundles | `/api/v1/bundles` | `GET /`, `GET /owner/my-bundles`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Reviews | `/api/v1/reviews` | `POST /`, `GET /`, `GET /:id`, `GET /rental/:rentalId` |
| Messages | `/api/v1/messages` | `GET /search`, `GET /rental/:rentalId`, `POST /rental/:rentalId`, `POST /rental/:rentalId/mark-read`, `POST /:id/read`, `DELETE /:id` |
| Notifications | `/api/v1/notifications` | `GET /`, `GET /unread-count`, `POST /mark-all-read`, `POST /fcm-token`, `DELETE /fcm-token`, `POST /:id/read`, `DELETE /:id` |
| Support | `/api/v1/support` | `GET /`, `POST /`, `GET /:id`, `POST /:id/message`, `PATCH /:id` (admin only) |

---

## Testing Checklist

### 1. Authentication
- [ ] Register a new user → receive verification email
- [ ] Verify email via the link in email → `isEmailVerified` becomes `true`
- [ ] Log in → receive `accessToken` in response and `refreshToken` cookie
- [ ] Access protected route without token → `401 Unauthorized`
- [ ] Refresh token flow → new access token issued
- [ ] Forgot password → receive reset email
- [ ] Reset password via link → can log in with new password
- [ ] Change password while logged in
- [ ] Log out → refresh token invalidated
- [ ] Send phone OTP → verify OTP → `isPhoneVerified` becomes `true`

### 2. Items
- [ ] Create an item with images
- [ ] Browse items by category, city, price range
- [ ] Search items via text search
- [ ] Check item availability for a date range
- [ ] Get price estimate for an item
- [ ] Edit/delete your own item
- [ ] Cannot edit someone else's item
- [ ] Owner dashboard stats endpoint returns correct counts

### 3. Cart
- [ ] Add an item to the cart with rental dates
- [ ] Add a bundle to the cart
- [ ] Update cart item dates / insurance option
- [ ] Remove a single cart item
- [ ] Clear the entire cart

### 4. Bundles
- [ ] Owner creates a bundle with multiple items and a discount
- [ ] Browse public bundles
- [ ] View bundle detail
- [ ] Owner edits/deletes their bundle

### 5. Rental Flow
- [ ] Renter requests a rental → `status: requested`
- [ ] Owner sees request and accepts → `status: owner_accepted`
- [ ] Owner rejects a request → `status: owner_rejected`
- [ ] Renter initiates Razorpay payment
- [ ] Payment verified → 15-min cancellation window opens
- [ ] Owner uploads pickup photos and confirms pickup → `status: rental_active`
- [ ] Rental period completes; owner uploads return photos and marks returned → `status: item_returned`
- [ ] Owner releases escrow → `status: payment_released`
- [ ] Owner reports damage on return

### 6. Cancellation & Refund
- [ ] Renter cancels before payment → `status: cancelled`, no charge
- [ ] Renter/owner cancels within 15-min window → full refund via Razorpay
- [ ] Cannot cancel after window closes
- [ ] Razorpay webhook updates payment status

### 7. Reviews
- [ ] Owner reviews renter after completion
- [ ] Renter reviews owner after completion
- [ ] Renter reviews item after completion
- [ ] Duplicate review blocked (409)

### 8. Notifications
- [ ] In-app notifications appear after rental events
- [ ] Mark a single notification as read
- [ ] Mark all notifications as read
- [ ] Unread count updates correctly
- [ ] Register/unregister FCM device token

### 9. Support Tickets
- [ ] User creates a support ticket
- [ ] User and support agent exchange messages on a ticket
- [ ] Admin updates ticket status (admin role required)

### 10. Security
- [ ] Rate limiting fires after 10 auth attempts in 15 min
- [ ] OTP rate limiting fires after 5 OTP requests in 1 hour
- [ ] JWT expired tokens rejected
- [ ] Cross-user item/rental access blocked (403)
- [ ] Admin-only routes reject non-admin users (403)
