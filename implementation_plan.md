# Comprehensive Implementation Plan: Batch 4 (Frontend Resilience & UX) & Batch 5 (Production Alignment & Test Reliability)

Continue taking over the RentGear repository from the current dirty working tree. This plan details the architectural and code-level changes to address all remaining audit findings in Batch 4 and Batch 5 without regressing Batches 1–3 or breaking existing APIs.

---

## User Review Required

> [!IMPORTANT]
> **Escrow Insurance Compensation Financial Model**:
> When a renter purchases insurance (`hasInsurance: true`) and damages an item where the estimated damage exceeds the security deposit (`damageDeducted > depositAmount`), the following policy is implemented:
> 1. The security deposit covers up to `depositAmount` (renter receives 0 refund of deposit).
> 2. The excess damage (`damageDeducted - depositAmount`) is compensated to the owner via the platform's insurance pool.
> 3. The owner receives: `rentalAmount + depositAmount + (damageDeducted - depositAmount) = rentalAmount + damageDeducted`.
> 4. If insurance was *not* purchased, the owner receives `rentalAmount + Math.min(damageDeducted, depositAmount)`, and excess damage must be recovered through support/dispute arbitration.
> 
> *Assumption*: We assume the insurance pool covers the excess up to the estimated damage without arbitrary capping in this version. If your business rules have a deductible or maximum payout limit, please advise.

> [!IMPORTANT]
> **Axios Interceptor Public-Route Behavior**:
> Previously, if *any* request returned 401 (e.g. unauthenticated visitors hitting endpoints or expired refresh tokens), `apiService.js` executed `window.location.href = '/auth/login'`.
> We will change this to:
> - If the user is on a public route (`/`, `/items`, `/items/:id`, `/bundles`, `/about-us`, `/how-it-works`, `/terms`, etc.) or already on `/auth/*`, clear local auth storage and notify context, but **do not force redirect to login**.
> - Only redirect to `/auth/login` if the current location is a protected route (or let `ProtectedRoute` perform route-level redirection).

---

## Proposed Changes

### Component: Backend Test Lifecycle & Auth Cache Repair

#### [MODIFY] [authMiddleware.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/middleware/authMiddleware.js)
- Export `clearAuthCache(userId)` and `clearAllAuthCache()`.
- When `clearAuthCache(userId)` is called, remove the user from `l1Cache` and call `redisClient.del(cacheKey)`. If no `userId` is passed, clear all `l1Cache` and flush Redis mock in test mode.
- In `authenticateUser`:
  - When returning cached data or database user, ensure `req.user` fields are consistent and include Mongoose ObjectId behavior if needed.
- In `authController.js`, `adminController.js`, and anywhere user state is mutated (email verification, password change, ban, unban, role update), call `clearAuthCache(user._id)`.

#### [MODIFY] [authController.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/controllers/authController.js)
- Restore 400 error in `verifyEmail` when `user` is not found with token:
  ```javascript
  if (!user) {
    return next(new AppError('Email verification link is invalid or has expired', 400));
  }
  ```
  (React 18 StrictMode double-invoke is already guarded on the frontend via `hasRun` ref in `EmailVerificationPage.js`).
- Call `clearAuthCache(user._id)` after email verification, password reset, and profile updates.

#### [MODIFY] [redisClient.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/config/redisClient.js)
- Add `flushall()`, `flushdb()`, and `clear()` methods to `MockRedisClient` so test setups can reset Redis state cleanly.

#### [MODIFY] [jest.setup.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/tests/setup/jest.setup.js)
- In `beforeEach` and `afterEach`:
  - Call `clearAllAuthCache()` to guarantee no test leaks cached authorization or user state to subsequent tests.

#### [MODIFY] [paymentController.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/controllers/paymentController.js)
- In `confirmPayment`, `refundPayment`, `releaseEscrowForRental`, `releaseEscrow`:
  - Support both populated documents and unpopulated ObjectId strings when comparing owner and renter:
    `String(rental.owner?._id || rental.owner) === String(ownerId)`
    `String(rental.renter?._id || rental.renter) === String(renterId)`
  - Ensure notification calls safely access `rental.owner?._id || rental.owner` and `rental.item?.title`.

#### [MODIFY] [rentalController.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/controllers/rentalController.js)
- Support populated and unpopulated IDs in `createRental`, `ownerAcceptRental`, `ownerRejectRental`, `cancelRental`, `markItemReturned`:
  `String(rental.owner?._id || rental.owner) === String(ownerId)`
  `String(rental.renter?._id || rental.renter) === String(renterId)`

#### [MODIFY] [payment.test.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/tests/payment.test.js) & [rental.test.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/tests/rental.test.js)
- Enhance `Rental.findById`, `Item.findById`, `EscrowPayment.findById` mocks to return a query chain object supporting `.populate()`, `.select()`, `.sort()`, `.lean()`.
- Update `MockUser.findById` to return users with `isEmailVerified: true` and honor the role passed in the access token or mock store.

---

### Component: Batch 4 — Frontend Resilience and UX

#### [NEW] [ErrorBoundary.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/components/common/ErrorBoundary.js)
- Reusable React Error Boundary component with:
  - `componentDidCatch(error, errorInfo)` logging.
  - Branded recovery UI with RentGear styling.
  - "Try Again" / "Reload Page" / "Return Home" reset action.
  - Safe error details toggle for development mode.

#### [MODIFY] [App.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/App.js)
- Wrap `<AppRoutes />` with `<ErrorBoundary>`.
- Ensure React Router and Context Providers (`AuthProvider`, `CartProvider`) remain intact and error recovery does not break route state.

#### [MODIFY] [apiService.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/services/apiService.js)
- Check `localStorage.getItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN)` before attempting a refresh on 401. If no token exists, do not attempt refresh and do not redirect public visitors.
- When refresh fails:
  - Clear `ACCESS_TOKEN` and `USER` from localStorage.
  - Emit custom event `window.dispatchEvent(new CustomEvent('auth:expired'))` so React context updates smoothly without a hard page reload.
  - Inspect current pathname `window.location.pathname`:
    - If on a public path (e.g. `/`, `/items`, `/bundles`, `/about-us`, `/how-it-works`, `/terms`, `/privacy-policy`, etc.) or already on `/auth/*`: **do not redirect**.
    - If on a protected path (e.g. `/profile`, `/rentals`, `/admin`, `/my-listings`, `/cart`): redirect to `/auth/login?redirect=${encodeURIComponent(currentPath)}`.
- Prevent refresh recursion with `_retryAttempted` flag and clear failed queue on terminal errors.

#### [MODIFY] [AuthContext.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/context/AuthContext.js)
- Replace empty catch blocks:
  - In `initializeAuth`: If error is 401/403, clear session; if it's a network error (server offline/no internet), preserve offline user or display connectivity error instead of aggressively wiping the login session.
  - In `refreshUser`: catch and set `authError` or return error status.
  - In `logout`: log warning on API failure and ensure local session is always wiped.
- Listen to `auth:expired` event from `apiService` to update `currentUser` and `isAuthenticated` state reactively.

#### [MODIFY] [BrowseItemsPage.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/pages/items/BrowseItemsPage.js)
- Add `const [error, setError] = useState(null);`
- In `fetchItems`: reset `setError(null)` before request. On catch, set user-visible error state (`setError('Unable to load items. Please check your connection and try again.')`).
- In render: if `error` and `!isLoading`, display an error alert/card with a "Try Again" retry button, rather than showing "No items found".
- Fix the ESLint warning on `buildFilters` dependency in `useCallback`.

#### [MODIFY] [ItemFormPage.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/pages/items/ItemFormPage.js)
- Fix image upload error handling:
  - If item is newly created, record `itemId` so that if `uploadItemImages` fails or partially fails, the user is not left in a state where clicking submit creates a duplicate item.
  - Filter and validate files in `handleImageChange` (enforce image types and size <= 5MB).
  - Prevent submitting undefined, null, or invalid image URLs.

#### [MODIFY] [App.test.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/App.test.js) & [NEW] [ErrorBoundary.test.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/frontend/src/components/common/ErrorBoundary.test.js)
- Replace default CRA boilerplate test with assertions verifying RentGear branding renders properly.
- Add test for `ErrorBoundary` component verifying fallback UI displays on unhandled component errors and resets on button click.

---

### Component: Batch 5 — Production Alignment & Reliability

#### [MODIFY] [.env.example](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/.env.example)
- Synchronize all runtime environment variables actually read by code:
  - `RAZORPAY_WEBHOOK_SECRET`
  - `FCM_SERVER_KEY`
  - `FIREBASE_SERVICE_ACCOUNT`
  - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
  - `REDIS_URL`
  - `FRONTEND_URL`
  - Include safe example values and descriptive comments only.

#### [MODIFY] [paymentController.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/controllers/paymentController.js) (Idempotency & Insurance Policy)
- **Payment Order Idempotency**:
  - In `createPaymentOrder`: query `EscrowPayment.findOne({ rental: rental._id, status: { $in: ['pending', 'authorized', 'captured', 'held', 'released'] } })`.
  - If a pending escrow payment already exists and has a `razorpayOrderId`, reuse the existing order details and return 200/201.
  - If already authorized/captured/released, return 400 ('Payment has already been authorized or processed for this rental').
- **Escrow Insurance Payout**:
  - In `releaseEscrowForRental`:
    - Calculate `damageDeducted = rental.damageDetails?.estimatedAmount || 0;`
    - Calculate `depositAmount = escrowPayment.depositAmount || 0;`
    - `renterReceives = Math.max(0, depositAmount - damageDeducted);`
    - `damageCoveredByDeposit = Math.min(damageDeducted, depositAmount);`
    - `insuranceCompensation = (rental.hasInsurance && damageDeducted > depositAmount) ? (damageDeducted - depositAmount) : 0;`
    - `ownerReceives = escrowPayment.rentalAmount + damageCoveredByDeposit + insuranceCompensation;`
    - Record full audit trail in `escrowPayment.payoutBreakdown`.
- **Delayed Escrow Auto-Release Cleanup**:
  - When manual release is triggered, if `escrowPayment.autoReleaseJobId`, remove or cancel the job from `escrowReleaseQueue` so no orphaned job fires later.

#### [MODIFY] [EscrowPayment.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/models/EscrowPayment.js)
- Add index on `{ razorpayOrderId: 1 }`.
- Add compound index or schema constraint for `{ rental: 1, status: 1 }`.

#### [MODIFY] [queues.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/config/queues.js) & [socket.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/config/socket.js) & [server.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/server.js)
- Implement `closeQueues()` in `queues.js` to gracefully close all Bull queues and worker connections.
- Implement `closeSocket()` in `socket.js` to disconnect clients and close Redis pub/sub clients (`pubClient.quit()`, `subClient.quit()`).
- Update `gracefulShutdown` in `server.js` to call `closeSocket()`, `closeQueues()`, and close MongoDB.
- Update `jest.setup.js` / test cleanup to ensure background handles are terminated.
- Remove `--forceExit` from `backend/package.json` test script.

#### [NEW] [wishlistController.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/controllers/wishlistController.js) & [wishlistRoutes.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/routes/wishlistRoutes.js)
- Implement genuine wishlist endpoints replacing the stub:
  - `GET /api/v1/wishlist`: get user's wishlisted items populated.
  - `POST /api/v1/wishlist/:itemId`: add item to user wishlist, increment `item.wishlistCount`.
  - `DELETE /api/v1/wishlist/:itemId`: remove item from user wishlist, decrement `item.wishlistCount`.
- Connect into `backend/src/routes/index.js`.

#### [MODIFY] [adminController.js](file:///C:/DISK%20D/Gunjan/Rent-gear-main/Rent-gear-main/backend/src/controllers/adminController.js)
- Fix aggregation bug: change `$sum: '$amount'` to `$sum: '$totalAmountPaid'` in `EscrowPayment` aggregation.
- Include statuses `['authorized', 'captured', 'held']` for escrow held stats.
- Call `clearAuthCache(id)` on `banUser`, `unbanUser`, and `updateUserRole`.

---

## Verification Plan

### Automated Tests
1. **Backend Tests**:
   - `npm test` in `backend` without `--forceExit` (all suites must pass: auth, payment, rental, items, messages, notifications, review, support).
   - Add new tests in `payment.test.js` verifying:
     - Payment order idempotency (rapid double-creation returns same order).
     - Escrow insurance compensation payout breakdown when damage exceeds deposit.
     - Manual escrow release cancels/bypasses auto-release job.
   - Add unit tests for wishlist controller.
2. **Frontend Tests & Build**:
   - Run `$env:CI='true'; npm test` in `frontend` (verifying `App.test.js` and `ErrorBoundary.test.js` pass).
   - Run `npm run build` in `frontend` (verifying zero build errors and zero critical ESLint warnings).

### Syntax & Git Diff Checks
- Run syntax check across modified backend JavaScript files (`node -c <file>`).
- Run `git diff --check` to verify no whitespace/newline errors.
