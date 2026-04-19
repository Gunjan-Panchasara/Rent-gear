# RentGear 🛠️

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
- 📦 **List & Browse Items** — Post items for rent, search by category, location, condition, price
- 🔐 **Auth System** — Register, login, email verification, phone OTP, JWT access + refresh tokens
- 📅 **Rental Workflow** — Create request → Owner accept/reject → Escrow payment → Pickup → Return → Release funds
- 💰 **Escrow Payments** — Razorpay-integrated escrow with 15-minute cancellation window
- 💬 **Real-time Chat** — Socket.io-powered in-rental messaging between owner and renter
- ⭐ **Reviews** — Owners review renters, renters review owners and items
- 🛡️ **Optional Insurance** — Per-rental insurance add-on
- 🔔 **Notifications** — In-app notification center
- 🎫 **Support Tickets** — Dispute, damage claim, and general support tickets
- 👤 **Trust Scores** — Dynamic trust scoring based on rentals and reviews

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS, Axios, React Router v6, Socket.io Client |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Payments | Razorpay |
| File Upload | Cloudinary (Multer middleware) |
| Real-time | Socket.io |
| Queue | Bull (Redis) — falls back to in-memory stub without Redis |
| Email | Nodemailer |
| SMS | Twilio (pluggable) |

---

## Project Structure

```
Rent-gear/
├── backend/
│   ├── src/
│   │   ├── config/         # DB, logger, queues, socket
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, error, rate-limit, validation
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
    │   ├── context/        # AuthContext
    │   ├── pages/          # Route-level pages
    │   ├── services/       # Axios API clients
    │   └── utils/          # Constants, helpers
    ├── .env
    └── package.json
```

---

## Getting Started

### Prerequisites
- Node.js ≥ 18
- MongoDB (local or Atlas)
- (Optional) Redis for Bull queues
- (Optional) Razorpay account for payments
- (Optional) Cloudinary account for image uploads
- (Optional) Nodemailer / SMTP credentials for emails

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

```env
NODE_ENV=development
PORT=5000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/rent-gear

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
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

# Cloudinary (optional — image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=RentGear <noreply@rentgear.in>

# Redis (optional — Bull queues; falls back to in-memory stub)
REDIS_URL=redis://localhost:6379

# OTP
OTP_EXPIRY_MINUTES=10

# Platform fee (default 10%)
PLATFORM_COMMISSION_RATE=0.10
```

### Frontend — `frontend/.env`

```env
REACT_APP_API_URL=http://localhost:5000/api/v1
REACT_APP_APP_NAME=RentGear
```

---

## Running the Application

```bash
# Start backend (from /backend)
npm run dev          # Uses nodemon for hot-reload
# or
npm start            # Production

# Start frontend (from /frontend)
npm start            # Starts CRA dev server on http://localhost:3000
npm run build        # Production build
```

---

## API Overview

| Domain | Base Path | Key Endpoints |
|--------|-----------|---------------|
| Auth | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /logout`, `GET /verify-email/:token`, `POST /reset-password/:token` |
| Items | `/api/v1/items` | `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/images` |
| Rentals | `/api/v1/rentals` | `POST /`, `GET /`, `GET /:id`, `POST /:id/owner-accept`, `POST /:id/item-returned` |
| Payments | `/api/v1/payments` | `POST /create-order`, `POST /verify-payment`, `POST /:rentalId/confirm-payment`, `POST /:rentalId/release-escrow` |
| Reviews | `/api/v1/reviews` | `POST /`, `GET /`, `GET /rental/:rentalId` |
| Messages | `/api/v1/messages` | `GET /rental/:rentalId`, `POST /rental/:rentalId`, `POST /rental/:rentalId/mark-read` |
| Notifications | `/api/v1/notifications` | `GET /`, `POST /:id/read`, `POST /mark-all-read` |
| Support | `/api/v1/support` | `POST /`, `GET /`, `GET /:id` |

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

### 2. Items
- [ ] Create an item with images
- [ ] Browse items by category, city, price range
- [ ] Search items via text search
- [ ] Edit/delete your own item
- [ ] Cannot edit someone else's item

### 3. Rental Flow
- [ ] Renter requests a rental → `status: requested`
- [ ] Owner sees request and accepts → `status: owner_accepted`
- [ ] Renter initiates Razorpay payment
- [ ] Payment succeeds → `status: item_picked_up`, 15-min window opens
- [ ] Owner confirms pickup → `status: rental_active`, window closes
- [ ] Rental period completes; owner marks returned → `status: item_returned`
- [ ] Owner releases escrow → `status: payment_released`

### 4. Cancellation & Refund
- [ ] Renter cancels before payment → `status: cancelled`, no charge
- [ ] Renter cancels within 15-min window → full refund via Razorpay
- [ ] Cannot cancel after window closes

### 5. Reviews
- [ ] Owner reviews renter after completion
- [ ] Renter reviews owner after completion
- [ ] Renter reviews item after completion
- [ ] Duplicate review blocked (409)

### 6. Security
- [ ] Rate limiting fires after 10 auth attempts in 15 min
- [ ] OTP rate limiting fires after 5 OTP requests in 1 hour
- [ ] JWT expired tokens rejected
- [ ] Cross-user item/rental access blocked (403)
