# RentGear — Full Project Documentation

## 1. Project Overview

RentGear is a peer-to-peer (P2P) rental marketplace built for India. It connects item owners with renters across categories like tools, electronics, vehicles, furniture, and more. The platform handles the full rental lifecycle — from listing and discovery, through booking and escrow payment, to return and fund release — with real-time chat, notifications, reviews, and dispute resolution built in.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Tailwind CSS, Axios, React Router v6, Socket.io Client |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Payments | Razorpay (escrow model) |
| File Upload | Cloudinary (via Multer middleware) |
| Real-time | Socket.io |
| Push Notifications | Firebase Cloud Messaging (FCM) |
| Queue | Bull (Redis) — falls back to in-memory stub without Redis |
| Email | Nodemailer (SMTP) |
| SMS | Twilio |
| Logging | Winston + winston-daily-rotate-file |
| Testing | Jest, Supertest, mongodb-memory-server |

---

## 3. Project Structure

```
Rent-gear/
├── backend/
│   ├── server.js               # Entry point — HTTP server, graceful shutdown
│   ├── src/
│   │   ├── app.js              # Express app setup, middleware, CSRF, routes
│   │   ├── config/             # DB, logger, queues, socket, cloudinary, firebase
│   │   ├── controllers/        # Route handler functions
│   │   ├── middleware/         # Auth, error, rate-limit, validation, image upload
│   │   ├── models/             # Mongoose schemas and models
│   │   ├── routes/             # Express routers
│   │   ├── services/           # Email, SMS, OTP, notifications, FCM
│   │   ├── utils/              # Pricing, tokens, response helpers, constants
│   │   └── tests/              # Jest test suites + setup
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/         # Shared UI components (layout, auth, items, common)
    │   ├── config/             # Firebase client config
    │   ├── context/            # AuthContext, CartContext
    │   ├── pages/              # Route-level page components
    │   ├── services/           # Axios API clients per domain
    │   └── utils/              # Constants, helpers, time utils
    ├── .env.example
    └── package.json
```

---

## 4. Backend — Entry Point & App Setup

### server.js
- Creates an `http.Server` wrapping the Express app
- Calls `initializeSocket(httpServer)` to attach Socket.io
- Calls `connectToDatabase()` then `initializeQueues()` before listening
- Listens on `PORT` (default 5000)
- Handles `SIGTERM`, `SIGINT`, `unhandledRejection`, `uncaughtException` with graceful shutdown (10s forced exit timeout)

### src/app.js
- Applies `helmet()` for security headers
- Configures CORS: allows only `FRONTEND_URL`, credentials enabled, methods GET/POST/PUT/PATCH/DELETE/OPTIONS
- HTTP request logging via `morgan` (skipped in test env), streamed to Winston
- Body parsers: JSON and URL-encoded (10mb limit each), cookie-parser
- Custom `csrfProtection` middleware: validates `Origin`/`Referer` header against `FRONTEND_URL` for all state-changing requests (skipped in test env)
- Global rate limiter applied to `/api`
- Health check at `GET /api/v1/health` (bypasses CSRF)
- All API routes mounted at `/api/v1`
- 404 handler for unknown routes
- Global error handler as last middleware

---

## 5. Backend — Configuration

### config/database.js
Connects to MongoDB using `MONGODB_URI`. Logs success or exits process on failure.

### config/logger.js
Winston logger with two transports:
- Console (colorized, development)
- `DailyRotateFile` for `combined-*.log` and `error-*.log` under `backend/logs/`

### config/socket.js
- Initializes Socket.io on the HTTP server
- JWT authentication middleware on every socket connection (reads token from `socket.handshake.auth.token`)
- Events handled:
  - `join_room` — validates user is renter or owner of the rental before joining room
  - `send_message` — persists message to MongoDB, emits `receive_message` to room
  - `typing_start` / `typing_stop` — broadcasts typing indicators
  - `mark_read` — bulk-marks messages as read in DB, emits `messages_read`
  - `disconnect` — emits `user_offline` to all rental rooms the socket was in
- Exports `getIO()` for use in other modules

### config/queues.js
- Uses Bull with Redis when `REDIS_URL` is set and `NODE_ENV !== 'test'`
- Falls back to `StubQueue` (in-memory, logs jobs) when Redis is unavailable
- Queues: `email`, `sms`, `notification`, `escrow-release`, `invoice`, `cleanup`, `return-reminder`, `review-request`
- Processors registered: email (welcome, verify_email, password_reset), SMS, notification, escrow release, invoice, return reminder (email + SMS), review request (email to both parties), cleanup
- All queues log failed jobs via `.on('failed')`

### config/cloudinary.js
Configures Cloudinary SDK with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

### config/firebaseAdmin.js
Initializes Firebase Admin SDK using the service account JSON file at `FIREBASE_SERVICE_ACCOUNT_PATH`.

### config/redisClient.js
Creates an `ioredis` client from `REDIS_URL` for use outside of Bull queues.

---

## 6. Backend — Database Models

### User
Fields: `firstName`, `lastName`, `email` (unique, lowercase), `passwordHash` (select:false), `phoneNumber`, `profilePicture`, `verificationLevel` (unverified / phone_email_verified / fully_verified), `isEmailVerified`, `isPhoneVerified`, `role` (user / support / admin), `trustScore` (0–100, default 50), `addresses[]`, `wishlist[]`, `refreshTokens[]` (hashed, select:false), `fcmDeviceTokens[]`, `isBanned`, `banReason`, rental stats, review stats.

Key methods:
- `comparePassword(candidate)` — bcrypt compare
- `generateEmailVerificationToken()` — SHA-256 hashed, 24h expiry
- `generatePhoneOtp()` — hashed OTP, configurable expiry
- `generatePasswordResetToken()` — SHA-256 hashed, 1h expiry
- `findByEmail(email)` — static helper

Pre-save hook hashes `passwordHash` when modified. Virtual `fullName`.

---

### Item
Fields: `owner` (ref User), `title`, `description`, `category` (enum of 36 categories), `images[]` (url, publicId, isMain), `condition` (new/like_new/good/fair/poor), `pricePerDay`, `pricePerWeek`, `pricePerMonth`, `depositAmount`, `minimumRentalDays`, `maximumRentalDays`, `location` (address, city, state, pincode, lat/lng), `isAvailable`, `isActive`, `averageRating`, `totalReviews`, `totalRentals`, `viewCount`, `wishlistCount`, `tags[]`, `specifications` (Map), `insuranceAvailable`, `insurancePricePerDay`.

Indexes: owner, category, location.city, isAvailable+isActive, averageRating, text index on title+description+tags.
Virtual `mainImage`.

---

### Rental
Fields: `rentalCode` (unique, auto-generated), `renter`/`owner`/`item` (refs), `status` (11 states — see below), `startDate`, `endDate`, `totalDays`, pricing fields, `hasInsurance`, `escrowPayment` (ref), `pickupVerification`, `returnVerification`, `damageDetails`, `refundDetails`, `cancellationWindowExpiresAt`, `windowClosed`, timestamps for each lifecycle event.

Rental status lifecycle:
```
requested → owner_accepted → awaiting_pickup → item_picked_up → rental_active → item_returned → payment_released
         ↘ owner_rejected
         ↘ cancelled (before payment)
         ↘ cancelled_after_payment (within 15-min window)
         ↘ disputed
```

Pre-save hook generates `rentalCode`. Virtual `rentalDuration`.

---

### EscrowPayment
Fields: `rental`/`renter`/`owner` (refs), `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`, `status` (pending/authorized/captured/held/released/refunded/partially_refunded/frozen), amount breakdown fields, `cancellationWindowOpen`, `cancellationWindowExpiresAt`, `payoutBreakdown` (ownerReceives, renterReceives, platformReceives, insurancePoolReceives, damageDeducted), freeze/unfreeze fields, refund fields.

---

### Review
Fields: `rental`, `reviewer`, `reviewedUser`, `reviewedItem`, `reviewType` (owner_review_of_renter / renter_review_of_owner / renter_review_of_item), `rating` (1–5), `comment` (max 1000 chars), `isVisible`.

Unique compound index on `(rental, reviewer, reviewType)` prevents duplicate reviews.

---

### Message
Fields: `rental`, `sender`, `receiver`, `content` (max 2000), `messageType` (text/image/system), `imageUrl`, `isRead`, `readAt`, `isDeleted`, `deletedAt`.

Indexes: rental, sender, receiver, createdAt desc.

---

### Notification
Fields: `user`, `title`, `body`, `type` (15 types including rental_request, payment_received, dispute_opened, etc.), `isRead`, `readAt`, `relatedRental`, `relatedItem`, `relatedTicket`, `channels` (email/sms/push booleans), `metadata`.

---

### SupportTicket
Fields: `ticketCode` (unique, auto-generated), `rental`, `raisedBy`, `assignedTo`, `type` (dispute/cancellation/damage_claim/payment_issue/general), `status` (open/assigned/in_progress/resolved/closed), `priority` (low/medium/high/urgent), `subject`, `description`, `attachments[]`, `messages[]` (threaded conversation), `resolutionNotes`, `escrowFrozen`, `damageClaimAmount`.

---

### Bundle
Fields: `title`, `description`, `owner`, `createdByPlatform`, `items[]` (item ref + quantity), `originalTotalPrice`, `discountPercentage` (0–50%), `bundlePrice`, `isActive`, `category`, `image`, `totalRentals`, `averageRating`.

---

### CartItem
Fields: `user`, `item` OR `bundle` (mutually exclusive — validated in pre-validate hook), `owner`, `startDate`, `endDate`, `totalDays`, `hasInsurance`, `notes`.

---

### AdminLog
Fields: `admin` (ref User), `action`, `entityType`, `entityId`, `details` (Mixed), `ipAddress`, `userAgent`. createdAt only (no updatedAt).

---

## 7. Backend — Middleware

### authMiddleware.js
- `authenticateUser` — extracts Bearer token, verifies JWT, loads user from DB, checks isActive and isBanned
- `optionalAuth` — same as above but does not block the request if token is missing or invalid
- `authorizeRoles(...roles)` — checks `req.user.role` against allowed roles, returns 403 if not permitted
- `requireEmailVerification` — returns 403 if `req.user.isEmailVerified` is false
- `requirePhoneVerification` — returns 403 if `req.user.isPhoneVerified` is false

### errorMiddleware.js
- `AppError` class — extends Error, adds `statusCode` and `isOperational` flag
- `globalErrorHandler` — Express error handler (4-arg), maps Mongoose CastError, duplicate key (11000), ValidationError, JWT errors to AppError instances. In development returns full stack; in production only exposes operational errors.

### rateLimitMiddleware.js
Three limiters (all skip in test env):
- `generalLimiter` — 1000 req/min per IP on all `/api` routes
- `authLimiter` — 1000 req/min per IP on auth routes
- `otpLimiter` — 500 req/min per IP on OTP routes

### validationMiddleware.js
Uses `express-validator`. Exports:
- `validateRequest` — runs `validationResult`, returns 400 with error array if invalid
- `registerValidation` — firstName, lastName, email, password (min 8, letter+number), confirmPassword match
- `loginValidation` — email, password required
- `phoneValidation` — phoneNumber format

### itemValidationMiddleware.js
- `createItemValidation` — title, description, category (enum), condition (enum), pricePerDay (min 0)
- `updateItemValidation` — same fields but all optional
- `listItemsQueryValidation` — page, limit, minPrice, maxPrice query params

### imageUploadMiddleware.js
Multer + Cloudinary storage. Accepts up to 5 images per upload. Exports `uploadItemImages` middleware.

---

## 8. Backend — Controllers

### authController.js
| Function | Description |
|---|---|
| `register` | Creates user, hashes refresh token, queues welcome + verify emails, returns accessToken |
| `login` | Validates credentials, checks ban/active status, issues tokens, caps refresh tokens at 5 |
| `logout` | Removes hashed refresh token from DB, clears cookie |
| `refreshAccessToken` | Verifies refresh token, checks hash exists in DB, issues new access token |
| `verifyEmail` | Validates SHA-256 hashed token + expiry, sets isEmailVerified |
| `sendPhoneOtp` | Generates OTP, saves hash to user, sends via SMS service (returns OTP in dev mode) |
| `verifyPhoneOtp` | Validates OTP hash + expiry, sets isPhoneVerified, updates verificationLevel |
| `forgotPassword` | Always returns success (prevents email enumeration), queues reset email if user exists |
| `resetPassword` | Validates token + expiry, enforces password rules, hashes via pre-save hook |
| `getProfile` | Returns sanitized user profile from req.user |
| `changePassword` | Verifies current password, enforces rules, saves new hash |

Refresh tokens are stored as SHA-256 hashes in DB. Raw token lives only in HttpOnly SameSite=Strict cookie.

---

### itemController.js
| Function | Description |
|---|---|
| `createItem` | Creates item with owner = req.user |
| `listItems` | Paginated list with filters: category, city, condition, minPrice, maxPrice, isAvailable |
| `getItemById` | Returns item, increments viewCount |
| `updateItem` | Owner-only update |
| `deleteItem` | Owner-only soft/hard delete |
| `getOwnerItems` | Lists all items for a given ownerId |
| `searchItems` | MongoDB text search on title+description+tags |
| `getItemsByCategory` | Filtered by category enum value |
| `uploadItemImages` | Uploads to Cloudinary, appends to item.images |
| `removeItemImage` | Deletes from Cloudinary, removes from item.images |
| `estimatePrice` | Returns price breakdown for given days without creating a rental |
| `checkAvailability` | Checks for overlapping active rentals on the item |
| `markUnavailable` | Owner sets isAvailable = false |
| `getOwnerDashboardStats` | Returns counts of active listings, total rentals, revenue, avg rating |

---

### rentalController.js
| Function | Description |
|---|---|
| `createRental` | Validates dates against item constraints, checks renter has no active rental, calculates pricing, creates Rental doc, notifies owner |
| `listRentals` | Returns rentals where user is renter or owner, paginated, filterable by status |
| `getRentalById` | Returns full rental with populated fields; enforces party-only access |
| `getOwnerRentals` | Owner's rentals only |
| `getRenterRentals` | Renter's rentals only |
| `ownerAcceptRental` | Sets status → owner_accepted, notifies renter |
| `ownerRejectRental` | Sets status → owner_rejected, notifies renter |
| `cancelRental` | Cancels if status is requested/owner_accepted/awaiting_pickup; blocks if active/completed |
| `checkCancellationWindowStatus` | Returns isWindowOpen, minutesRemaining, expiresAt |
| `markItemPickedUp` | Owner confirms handover → rental_active, closes cancellation window |
| `uploadPickupPhotos` | Either party uploads photo URLs to pickupVerification |
| `markItemReturned` | Owner marks return → item_returned, records conditionReported |
| `uploadReturnPhotos` | Either party uploads return photo URLs |
| `reportDamage` | Owner reports damage → status: disputed, isDisputeActive: true |

---

### paymentController.js
| Function | Description |
|---|---|
| `createPaymentOrder` | Creates Razorpay order (amount in paise), creates EscrowPayment record |
| `verifyPayment` | Verifies Razorpay HMAC signature, sets escrow → authorized, opens 15-min cancellation window, sets rental → item_picked_up |
| `getPaymentByRentalId` | Returns escrow payment with live window status |
| `confirmPayment` | Owner confirms pickup → captures Razorpay payment, closes window, rental → rental_active |
| `refundPayment` | Within 15-min window: full Razorpay refund, rental → cancelled_after_payment |
| `releaseEscrow` | After item_returned: calculates payout breakdown, sets escrow → released, rental → payment_released |
| `getOwnerPayouts` | Paginated list of released/captured escrow payments for owner |
| `handleRazorpayWebhook` | Verifies webhook signature, handles payment.captured / payment.failed / refund.processed events |

---

### reviewController.js
| Function | Description |
|---|---|
| `createReview` | Validates rental is completed, reviewer is a party, reviewType matches role, no duplicate (409 on unique index violation) |
| `getReviews` | Public list filterable by reviewedUser, reviewedItem, reviewType |
| `getReviewById` | Single review by ID |
| `getReviewsByRental` | All reviews for a rental |

---

### messageController.js
| Function | Description |
|---|---|
| `getChatHistory` | Paginated messages for a rental (party-only access) |
| `sendMessage` | Creates message via REST (Socket.io is the primary path) |
| `markAsRead` | Marks single message as read |
| `markRentalMessagesAsRead` | Bulk marks all unread messages in a rental as read |
| `deleteMessage` | Soft-deletes (sets isDeleted, deletedAt) |
| `searchMessages` | Text search across user's rental messages |

---

### notificationController.js
| Function | Description |
|---|---|
| `getNotifications` | Paginated notifications for req.user, filterable by isRead |
| `markNotificationRead` | Sets isRead + readAt |
| `markAllNotificationsRead` | Bulk update all unread for user |
| `deleteNotification` | Hard delete |
| `getUnreadCount` | Returns count of unread notifications |
| `registerFcmToken` | Adds FCM device token to user.fcmDeviceTokens |
| `unregisterFcmToken` | Removes FCM device token |

---

### supportController.js
| Function | Description |
|---|---|
| `createTicket` | Creates SupportTicket, optionally links to rental |
| `listTickets` | User sees own tickets; admin/support sees all |
| `getTicketById` | Party or admin access |
| `addMessage` | Appends message to ticket.messages thread |
| `updateTicket` | Admin-only: update status, priority, assignedTo, resolutionNotes |

---

### categoryController.js
Returns the list of all supported item categories.

---

## 9. Backend — Routes

### Base path: `/api/v1`

#### Auth — `/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Register new user |
| POST | `/login` | No | Login |
| POST | `/logout` | Yes | Logout, invalidate refresh token |
| POST | `/refresh-token` | No | Issue new access token |
| GET | `/verify-email/:token` | No | Verify email address |
| POST | `/send-phone-otp` | Yes | Send OTP to phone |
| POST | `/verify-phone-otp` | Yes | Verify phone OTP |
| POST | `/forgot-password` | No | Request password reset email |
| POST | `/reset-password/:token` | No | Reset password |
| GET | `/profile` | Yes | Get own profile |
| PUT | `/change-password` | Yes | Change password |

#### Items — `/items`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | Optional | List/filter items |
| GET | `/search` | Optional | Text search |
| GET | `/estimate-price` | Optional | Price estimate |
| GET | `/category/:category` | Optional | Items by category |
| GET | `/owner/dashboard-stats` | Yes | Owner stats |
| GET | `/owner/:ownerId` | Yes | Items by owner |
| GET | `/:id/availability` | Optional | Check availability |
| GET | `/:id` | Optional | Item detail |
| POST | `/` | Yes | Create item |
| PUT | `/:id` | Yes | Update item |
| DELETE | `/:id` | Yes | Delete item |
| POST | `/:id/images` | Yes | Upload images |
| DELETE | `/:id/images/:imageId` | Yes | Remove image |
| POST | `/:id/mark-unavailable` | Yes | Mark unavailable |

#### Rentals — `/rentals`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | Yes | List own rentals |
| POST | `/` | Yes | Create rental request |
| GET | `/owner/my-rentals` | Yes | Owner's rentals |
| GET | `/renter/my-rentals` | Yes | Renter's rentals |
| GET | `/:id` | Yes | Rental detail |
| POST | `/:id/owner-accept` | Yes | Owner accepts |
| POST | `/:id/owner-reject` | Yes | Owner rejects |
| POST | `/:id/cancel` | Yes | Cancel rental |
| GET | `/:id/cancellation-window-status` | Yes | Window status |
| POST | `/:id/upload-pickup-photos` | Yes | Upload pickup photos |
| POST | `/:id/item-picked-up` | Yes | Mark picked up |
| POST | `/:id/upload-return-photos` | Yes | Upload return photos |
| POST | `/:id/item-returned` | Yes | Mark returned |
| POST | `/:id/report-damage` | Yes | Report damage |

#### Payments — `/payments`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/webhook` | No (signature) | Razorpay webhook |
| POST | `/create-order` | Yes | Create Razorpay order |
| POST | `/verify-payment` | Yes | Verify payment signature |
| GET | `/owner/payouts` | Yes | Owner payout history |
| GET | `/:rentalId` | Yes | Payment status |
| POST | `/:rentalId/confirm-payment` | Yes | Owner confirms pickup |
| POST | `/:rentalId/refund` | Yes | Refund within window |
| POST | `/:rentalId/release-escrow` | Yes | Release escrow |

#### Reviews — `/reviews`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | Yes | Create review |
| GET | `/` | No | List reviews |
| GET | `/rental/:rentalId` | No | Reviews for rental |
| GET | `/:id` | No | Single review |

#### Messages — `/messages`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/search` | Yes | Search messages |
| GET | `/rental/:rentalId` | Yes | Chat history |
| POST | `/rental/:rentalId` | Yes | Send message (REST) |
| POST | `/rental/:rentalId/mark-read` | Yes | Mark rental messages read |
| POST | `/:id/read` | Yes | Mark single message read |
| DELETE | `/:id` | Yes | Delete message |

#### Notifications — `/notifications`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | Yes | List notifications |
| GET | `/unread-count` | Yes | Unread count |
| POST | `/mark-all-read` | Yes | Mark all read |
| POST | `/fcm-token` | Yes | Register FCM token |
| DELETE | `/fcm-token` | Yes | Unregister FCM token |
| POST | `/:id/read` | Yes | Mark one read |
| DELETE | `/:id` | Yes | Delete notification |

#### Support — `/support`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | Yes | List tickets |
| POST | `/` | Yes | Create ticket |
| GET | `/:id` | Yes | Ticket detail |
| POST | `/:id/message` | Yes | Add message to ticket |
| PATCH | `/:id` | Admin | Update ticket |

#### Other
- `GET /categories` — list all item categories
- `GET /cart`, `POST /cart`, etc. — cart management
- `GET /bundles`, `POST /bundles`, etc. — bundle management
- `GET /users`, `GET /admin`, `GET /wishlist` — stub endpoints (Phase 5+)

---

## 10. Backend — Services

### emailService.js
Nodemailer transporter using SMTP credentials. Functions:
- `sendEmail({ to, subject, html })` — generic send
- `sendWelcomeEmail(user)` — welcome HTML email
- `sendEmailVerificationEmail(user, token)` — verification link email
- `sendPasswordResetEmail(user, token)` — reset link email

### smsService.js
Twilio client wrapper. Functions:
- `sendSms(to, message)` — generic SMS
- `sendReturnReminderSms(phone, itemTitle, returnDate)` — return reminder SMS
Falls back to console log in development if Twilio credentials are absent.

### notificationService.js
`createNotification({ user, title, body, type, relatedRental, relatedItem, relatedTicket, channels, metadata })`:
1. Persists Notification document to MongoDB
2. If `channels.email` and `metadata.userEmail` — queues email job
3. If `channels.sms` and `metadata.phoneNumber` — queues SMS job
4. If `channels.push` — calls `sendPushToUser` via FCM

### fcmService.js
`sendPushToUser(userId, { title, body, data })`:
- Loads user's `fcmDeviceTokens` from DB
- Sends multicast FCM message via Firebase Admin SDK
- Removes invalid/unregistered tokens from user record

### otpService (src/services/)
- `sendPhoneOtp(user, phoneNumber)` — generates OTP, hashes and saves to user, sends via SMS
- `verifyPhoneOtp(user, otp)` — compares hash, checks expiry, returns `{ valid, reason }`

---

## 11. Backend — Utilities

### pricingUtils.js
- `calculateRentalAmount(pricePerDay, pricePerWeek, pricePerMonth, totalDays)` — applies monthly then weekly rates greedily to minimize cost
- `calculatePlatformFee(rentalAmount)` — `rentalAmount × PLATFORM_FEE_RATE` (default 10%)
- `calculateInsuranceFee(rentalAmount, hasInsurance)` — `rentalAmount × 15%` if opted in
- `calculateGST(platformFee, insuranceFee)` — 18% GST on (platformFee + insuranceFee) only
- `calculatePriceBreakdown(rentalAmount, depositAmount, hasInsurance)` — returns full breakdown object
- `calculateOwnerPayout(rentalAmount)` — owner receives full rental amount (platform fee is charged on top)

### tokenUtils.js
- `generateAccessToken(userId, role)` — signs JWT with `JWT_SECRET`, expiry from `JWT_EXPIRES_IN`
- `generateRefreshToken(userId)` — signs JWT with `JWT_REFRESH_SECRET` + UUID jti for uniqueness
- `verifyAccessToken(token)` / `verifyRefreshToken(token)` — jwt.verify wrappers

### responseHandler.js
- `sendSuccess(res, statusCode, message, data)` — `{ success: true, message, data, timestamp }`
- `sendError(res, statusCode, message, errors)` — `{ success: false, message, errors, timestamp }`

### constants.js
Frozen objects: `RENTAL_STATUS`, `VERIFICATION_LEVELS`, `USER_ROLES`, `ITEM_CATEGORIES`, `TICKET_TYPES`, `TICKET_STATUS`.
Numeric constants: `PLATFORM_COMMISSION_RATE` (0.10), `GST_RATE` (0.18), `ESCROW_AUTO_RELEASE_DAYS` (7), `OTP_EXPIRY_MINUTES` (10), `PAYMENT_WINDOW_MINUTES` (15).

### generateCode.js
- `generateRentalCode()` — e.g. `RG-XXXXXXXX`
- `generateTicketCode()` — e.g. `TKT-XXXXXXXX`

### otpUtils.js
- `generateOtp()` — 6-digit numeric OTP
- `hashOtp(otp)` — bcrypt hash for storage

---

## 12. Backend — Tests

Location: `backend/src/tests/`

Setup files:
- `setup/globalSetup.js` — starts `mongodb-memory-server` before all tests
- `setup/globalTeardown.js` — stops in-memory MongoDB after all tests
- `setup/jest.setup.js` — connects Mongoose to in-memory DB, clears collections between tests

Test suites:
| File | Coverage |
|---|---|
| `auth.test.js` | Register, login, logout, email verify, phone OTP, forgot/reset password, change password, token refresh |
| `items.test.js` | Create, list, get, update, delete, search, category filter, image upload |
| `rental.test.js` | Create rental, owner accept/reject, cancel, pickup, return, damage report |
| `payment.test.js` | Create order, verify payment, confirm, refund within window, release escrow |
| `review.test.js` | Create review, duplicate prevention, list by rental |
| `messages.test.js` | Send, fetch history, mark read, delete |
| `notifications.test.js` | List, mark read, mark all read, unread count |
| `support.test.js` | Create ticket, list, get, add message, admin update |

Run: `npm test` (with coverage) from `backend/`

---

## 13. Frontend — Overview

React 19 SPA using Create React App. Tailwind CSS for styling. React Router v6 for routing. Axios for API calls. Socket.io client for real-time chat. Firebase SDK for push notifications. react-hot-toast for toast notifications.

---

## 14. Frontend — App Entry & Routing (App.js)

Providers wrapping the app (outermost to innermost):
1. `BrowserRouter`
2. `AuthProvider`
3. `CartProvider`
4. `Toaster` (react-hot-toast, top-right, 4s duration)
5. `Navbar` + `Routes`

Route guards:
- `ProtectedRoute` — redirects to `/auth/login` if not authenticated
- `PublicOnlyRoute` — redirects to `/` if already authenticated (login/register pages)

Full route map:
| Path | Component | Guard |
|---|---|---|
| `/` | HomePage | None |
| `/about-us` | AboutUsPage | None |
| `/how-it-works` | HowItWorksPage | None |
| `/auth/login` | LoginPage | PublicOnly |
| `/auth/register` | RegisterPage | PublicOnly |
| `/auth/forgot-password` | ForgotPasswordPage | PublicOnly |
| `/auth/reset-password/:token` | ResetPasswordPage | PublicOnly |
| `/auth/verify-email/:token` | EmailVerificationPage | None |
| `/auth/verify-phone` | PhoneVerificationPage | Protected |
| `/profile` | UserProfilePage | Protected |
| `/dashboard` | Redirect → /profile | — |
| `/items` | BrowseItemsPage | None |
| `/items/search` | BrowseItemsPage | None |
| `/items/new` | ItemFormPage | Protected |
| `/items/category/:category` | CategoryPage | None |
| `/items/:id` | ItemDetailPage | None |
| `/items/:id/edit` | ItemFormPage | Protected |
| `/my-listings` | MyListingsPage | Protected |
| `/rentals` | MyRentalsPage | Protected |
| `/rentals/:id` | RentalDetailPage | Protected |
| `/rentals/:rentalId/chat` | ChatPage | Protected |
| `/notifications` | NotificationsPage | Protected |
| `/support` | SupportTicketsPage | Protected |
| `/support/:id` | SupportTicketDetailPage | Protected |
| `/cart` | CartPage | Protected |
| `/bundles` | BundlesPage | None |
| `/bundles/new` | BundleFormPage | Protected |
| `/bundles/:id` | BundleDetailPage | None |
| `/bundles/:id/edit` | BundleFormPage | Protected |
| `/my-bundles` | MyBundlesPage | Protected |
| `*` | NotFoundPage | — |

---

## 15. Frontend — Context

### AuthContext.js
State: `currentUser`, `isAuthenticated`, `isLoading`, `authError`

On mount: reads `accessToken` from localStorage, optimistically restores user from localStorage, then validates by calling `GET /auth/profile`. Clears session if token is invalid.

Methods exposed via context:
- `login(email, password)` — calls API, stores accessToken + user in localStorage
- `register(firstName, lastName, email, password, confirmPassword)` — calls API
- `logout()` — calls API (ignores errors), clears localStorage, resets state
- `updateCurrentUser(userData)` — updates state + localStorage
- `clearAuthError()` — resets authError

### CartContext.js
Manages cart state. Provides add, remove, update, clear cart operations. Syncs with backend cart API.

---

## 16. Frontend — API Service Layer

### apiService.js (Axios instance)
- `baseURL`: `REACT_APP_API_URL` (default `http://localhost:5000/api/v1`)
- `withCredentials: true` (sends HttpOnly refresh token cookie)
- Request interceptor: attaches `Authorization: Bearer <accessToken>` from localStorage
- Response interceptor: on 401, attempts token refresh via `POST /auth/refresh-token`. Queues concurrent failed requests and retries them with the new token. On refresh failure, clears localStorage and redirects to `/auth/login`.

### Domain API services
Each service imports `apiService` and wraps endpoints:

| File | Domain |
|---|---|
| `authApiService.js` | register, login, logout, getProfile, verifyEmail, sendPhoneOtp, verifyPhoneOtp, forgotPassword, resetPassword, changePassword |
| `itemApiService.js` | listItems, getItem, createItem, updateItem, deleteItem, searchItems, uploadImages, estimatePrice, checkAvailability |
| `rentalApiService.js` | createRental, listRentals, getRental, ownerAccept, ownerReject, cancel, markPickedUp, markReturned, reportDamage, uploadPhotos |
| `paymentApiService.js` | createOrder, verifyPayment, confirmPayment, refundPayment, releaseEscrow, getPaymentStatus, getOwnerPayouts |
| `reviewApiService.js` | createReview, getReviews, getReviewsByRental |
| `messageApiService.js` | getChatHistory, sendMessage, markAsRead, markRentalMessagesAsRead |
| `notificationApiService.js` | getNotifications, markRead, markAllRead, getUnreadCount, registerFcmToken |
| `supportApiService.js` | createTicket, listTickets, getTicket, addMessage |

---

## 17. Frontend — Pages

### Auth Pages (`pages/auth/`)
- `LoginPage` — email/password form, calls `AuthContext.login`, redirects to `/`
- `RegisterPage` — full registration form with confirm password
- `ForgotPasswordPage` — email input, calls forgotPassword API
- `ResetPasswordPage` — new password + confirm, reads token from URL params
- `EmailVerificationPage` — reads token from URL, calls verifyEmail API, shows result
- `PhoneVerificationPage` — phone input + OTP input, two-step flow

### Item Pages (`pages/items/`)
- `BrowseItemsPage` — grid of items with filters (category, city, price range, condition), pagination
- `ItemDetailPage` — full item view, pricing calculator, rental request form, reviews section
- `ItemFormPage` — create/edit item form (shared), image upload, location, pricing fields
- `MyListingsPage` — owner's items with edit/delete/availability toggle
- `CategoryPage` — items filtered by category from URL param

### Rental Pages (`pages/rentals/`)
- `MyRentalsPage` — tabbed view of active/past rentals as renter and owner
- `RentalDetailPage` — full rental detail, status-based action buttons (accept, reject, cancel, confirm pickup, mark returned, release escrow, report damage), payment integration, cancellation window countdown

### Chat Page (`pages/chat/`)
- `ChatPage` — Socket.io powered real-time chat for a rental. Connects to `rental:<rentalId>` room. Shows message history, typing indicators, online/offline status. Marks messages as read on view.

### Profile Page (`pages/profile/`)
- `UserProfilePage` — view/edit profile, addresses, trust score, rental stats, wishlist, change password

### Notifications Page (`pages/notifications/`)
- `NotificationsPage` — list of notifications with read/unread state, mark all read button

### Support Pages (`pages/support/`)
- `SupportTicketsPage` — list of user's support tickets
- `SupportTicketDetailPage` — ticket thread view, add message form

### Static Pages
- `HomePage` — landing page with hero, categories, featured items, how it works summary
- `AboutUsPage` — about the platform
- `HowItWorksPage` — step-by-step rental process explanation
- `NotFoundPage` — 404 page

### Cart & Bundle Pages
- `CartPage` — cart items list, date selection, insurance toggle, proceed to rental
- `BundlesPage` — browse platform and user bundles
- `BundleDetailPage` — bundle items, pricing, rent bundle action
- `BundleFormPage` — create/edit bundle
- `MyBundlesPage` — owner's bundles

---

## 18. Frontend — Components

### layout/
- `Navbar` — responsive navigation bar, auth state aware (shows login/register or profile/logout), notification badge, cart badge

### auth/
- `ProtectedRoute` — wraps routes requiring authentication

### items/
- Item card, image gallery, price display, availability badge, rating stars components

### common/
- Shared UI: loading spinner, modal, pagination, empty state, error boundary components

---

## 19. Frontend — Utilities

### apiConstants.js
- `API_ENDPOINTS` — all API URL strings
- `LOCAL_STORAGE_KEYS` — `ACCESS_TOKEN`, `USER`

### supportConstants.js
- Ticket type and status label maps for display

### timeUtils.js
- Date formatting helpers (relative time, date range display, countdown)

---

## 20. Frontend — Firebase (Push Notifications)

### config/firebase.js
Initializes Firebase app with env vars (`REACT_APP_FIREBASE_*`). Exports `messaging` instance.

### services/pushMessaging.js
- `requestNotificationPermission()` — requests browser permission, gets FCM token, registers with backend
- `onMessageListener()` — foreground message handler

### public/firebase-messaging-sw.js
Service worker for background push notifications. Firebase config injected at build time via `scripts/inject-firebase-messaging-sw.js`.

---

## 21. Security Architecture

| Concern | Implementation |
|---|---|
| Password storage | bcrypt with configurable salt rounds (default 12) |
| Access tokens | JWT, 15-min expiry, signed with `JWT_SECRET` |
| Refresh tokens | JWT, 7-day expiry, stored as SHA-256 hash in DB, delivered via HttpOnly SameSite=Strict cookie |
| CSRF protection | Origin/Referer header validation on all state-changing requests |
| Rate limiting | express-rate-limit on all API, auth, and OTP routes |
| Security headers | helmet() |
| Input validation | express-validator on all write endpoints |
| Authorization | Role-based (user/support/admin) + party-based (renter/owner) checks on every sensitive endpoint |
| Payment verification | Razorpay HMAC-SHA256 signature verification on payment callback and webhook |
| Email enumeration | Forgot password always returns success regardless of email existence |
| Sensitive fields | passwordHash, refreshTokens, OTP fields all have `select: false` in Mongoose schema |

---

## 22. Pricing & Fee Model

```
Total Charged = Rental Amount + Deposit + Platform Fee + Insurance Fee + GST

Platform Fee  = Rental Amount × 10%
Insurance Fee = Rental Amount × 15%  (only if opted in)
GST           = (Platform Fee + Insurance Fee) × 18%

Owner Payout  = Rental Amount  (platform fee is charged on top, not deducted from owner)
Deposit       = Returned to renter after successful return (minus any damage deduction)
```

Rental amount uses tiered pricing: monthly rate applied first, then weekly, then daily for remaining days.

---

## 23. Environment Variables Reference

### Backend (`backend/.env`)
| Variable | Description |
|---|---|
| `NODE_ENV` | development / production / test |
| `PORT` | Server port (default 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Access token signing secret |
| `JWT_REFRESH_SECRET` | Refresh token signing secret |
| `JWT_EXPIRES_IN` | Access token expiry (e.g. 15m) |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry (e.g. 7d) |
| `BCRYPT_SALT_ROUNDS` | bcrypt rounds (default 12) |
| `FRONTEND_URL` | Allowed CORS origin |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password / app password |
| `FROM_EMAIL` | Sender email address |
| `FROM_NAME` | Sender display name |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | Twilio phone number |
| `REDIS_URL` | Redis connection URL (optional) |
| `OTP_EXPIRY_MINUTES` | OTP validity duration (default 10) |
| `PLATFORM_COMMISSION_RATE` | Platform fee rate (default 0.10) |
| `ESCROW_AUTO_RELEASE_DAYS` | Days before auto escrow release (default 7) |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Path to Firebase service account JSON |

### Frontend (`frontend/.env`)
| Variable | Description |
|---|---|
| `REACT_APP_API_URL` | Backend API base URL |
| `REACT_APP_APP_NAME` | App display name |
| `REACT_APP_FIREBASE_API_KEY` | Firebase web API key |
| `REACT_APP_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `REACT_APP_FIREBASE_PROJECT_ID` | Firebase project ID |
| `REACT_APP_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `REACT_APP_FIREBASE_MESSAGING_SENDER_ID` | FCM sender ID |
| `REACT_APP_FIREBASE_APP_ID` | Firebase app ID |
| `REACT_APP_FIREBASE_VAPID_KEY` | Web push VAPID key |

---

## 24. Running the Project

```bash
# Backend
cd backend
cp .env.example .env      # fill in your values
npm install
npm run dev               # nodemon hot-reload on port 5000

# Frontend
cd frontend
cp .env.example .env      # fill in your values
npm install
npm start                 # CRA dev server on port 3000
```

Production:
```bash
cd backend && npm start
cd frontend && npm run build   # static files in frontend/build/
```

Tests:
```bash
cd backend && npm test         # Jest with coverage
```
