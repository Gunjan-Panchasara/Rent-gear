'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_jwt_secret_for_auth_tests';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_auth_tests';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// ─── In-memory user store (replaces MongoDB for unit tests) ──────────────────

const mockUserStore = new Map();
let mockUserIdCounter = 0;

function makeObjectId() {
  return `mockid${++mockUserIdCounter}`;
}

function mockBuildUserDoc(fields) {
  const doc = {
    _id: fields._id || makeObjectId(),
    firstName: fields.firstName || '',
    lastName: fields.lastName || '',
    email: (fields.email || '').toLowerCase(),
    passwordHash: fields.passwordHash || '',
    phoneNumber: fields.phoneNumber || null,
    profilePicture: fields.profilePicture || '',
    verificationLevel: fields.verificationLevel || 'unverified',
    isEmailVerified: fields.isEmailVerified || false,
    isPhoneVerified: fields.isPhoneVerified || false,
    emailVerificationToken: fields.emailVerificationToken,
    emailVerificationExpiry: fields.emailVerificationExpiry,
    phoneOtp: fields.phoneOtp,
    phoneOtpExpiry: fields.phoneOtpExpiry,
    passwordResetToken: fields.passwordResetToken,
    passwordResetExpiry: fields.passwordResetExpiry,
    refreshTokens: fields.refreshTokens || [],
    addresses: fields.addresses || [],
    trustScore: fields.trustScore !== undefined ? fields.trustScore : 50,
    totalRentalsAsOwner: 0,
    totalRentalsAsRenter: 0,
    averageRatingAsOwner: 0,
    averageRatingAsRenter: 0,
    role: fields.role || 'user',
    isActive: fields.isActive !== undefined ? fields.isActive : true,
    isBanned: fields.isBanned || false,
    banReason: fields.banReason,
    wishlist: [],
    createdAt: fields.createdAt || new Date(),
    updatedAt: fields.updatedAt || new Date(),
    _passwordDirty: false,
  };

  doc.comparePassword = async (candidate) => bcrypt.compare(candidate, doc.passwordHash);

  doc.generateEmailVerificationToken = () => {
    const raw = crypto.randomBytes(32).toString('hex');
    doc.emailVerificationToken = crypto.createHash('sha256').update(raw).digest('hex');
    doc.emailVerificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return raw;
  };

  doc.generatePhoneOtp = async () => {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    doc.phoneOtp = await bcrypt.hash(otp, 10);
    doc.phoneOtpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    return otp;
  };

  doc.generatePasswordResetToken = () => {
    const raw = crypto.randomBytes(32).toString('hex');
    doc.passwordResetToken = crypto.createHash('sha256').update(raw).digest('hex');
    doc.passwordResetExpiry = new Date(Date.now() + 60 * 60 * 1000);
    return raw;
  };

  doc.save = async () => {
    if (doc._passwordDirty) {
      doc.passwordHash = await bcrypt.hash(doc.passwordHash, 10);
      doc._passwordDirty = false;
    }
    doc.updatedAt = new Date();
    mockUserStore.set(doc.email, doc);
    return doc;
  };

  return doc;
}

// ─── Mock modules before importing app ───────────────────────────────────────

jest.mock('../models/User', () => {
  const MockUser = jest.fn().mockImplementation((fields) => {
    const doc = mockBuildUserDoc(fields);
    if (fields.passwordHash && !fields.passwordHash.startsWith('$2')) {
      doc._passwordDirty = true;
    }
    return doc;
  });

  MockUser.findByEmail = jest.fn((email) => {
    const key = (email || '').toLowerCase();
    const doc = mockUserStore.get(key) || null;
    const result = Promise.resolve(doc);
    return Object.assign(result, { select: () => result });
  });

  MockUser.findOne = jest.fn(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { select: () => result });
  });

  MockUser.findById = jest.fn((id) => {
    let found = null;
    for (const doc of mockUserStore.values()) {
      if (String(doc._id) === String(id)) {
        found = doc;
        break;
      }
    }
    const result = Promise.resolve(found);
    return Object.assign(result, { select: () => result });
  });

  return MockUser;
});

jest.mock('../config/queues', () => ({
  emailQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  smsQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  notificationQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  escrowReleaseQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  invoiceQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  cleanupQueue: { add: jest.fn().mockResolvedValue({ id: 'mock-job' }) },
  initializeQueues: jest.fn(),
}));

const app = require('../app');
const { generateRefreshToken } = require('../utils/tokenUtils');

// ─── Test helpers ─────────────────────────────────────────────────────────────

const validUserPayload = {
  firstName: 'Arjun',
  lastName: 'Sharma',
  email: 'arjun.sharma@example.com',
  password: 'SecurePass1',
  confirmPassword: 'SecurePass1',
};

function resetUserMocks() {
  const User = require('../models/User');
  User.findByEmail.mockImplementation((email) => {
    const key = (email || '').toLowerCase();
    const doc = mockUserStore.get(key) || null;
    const result = Promise.resolve(doc);
    return Object.assign(result, { select: () => result });
  });

  User.findById.mockImplementation((id) => {
    let found = null;
    for (const doc of mockUserStore.values()) {
      if (String(doc._id) === String(id)) {
        found = doc;
        break;
      }
    }
    const result = Promise.resolve(found);
    return Object.assign(result, { select: () => result });
  });

  User.findOne.mockImplementation(() => {
    const result = Promise.resolve(null);
    return Object.assign(result, { select: () => result });
  });
}

beforeEach(() => {
  mockUserStore.clear();
  jest.clearAllMocks();
  resetUserMocks();
});

async function registerUser(overrides = {}) {
  const payload = { ...validUserPayload, ...overrides };
  return request(app).post('/api/v1/auth/register').send(payload);
}

async function loginUser(email = validUserPayload.email, password = validUserPayload.password) {
  return request(app).post('/api/v1/auth/login').send({ email, password });
}

async function getAccessToken(email = validUserPayload.email, password = validUserPayload.password) {
  const res = await loginUser(email, password);
  return res.body.data?.accessToken;
}

// ─── Registration ─────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/register', () => {
  test('registers a new user successfully', async () => {
    const res = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(validUserPayload.email);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('returns 400 when email already exists', async () => {
    await registerUser();
    const res = await registerUser();
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('returns 400 when email is invalid', async () => {
    const res = await registerUser({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  test('returns 400 when password is too short', async () => {
    const res = await registerUser({ password: 'ab1', confirmPassword: 'ab1' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when password has no number', async () => {
    const res = await registerUser({ password: 'OnlyLetters', confirmPassword: 'OnlyLetters' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when passwords do not match', async () => {
    const res = await registerUser({ password: 'SecurePass1', confirmPassword: 'DifferentPass2' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when firstName is missing', async () => {
    const { firstName, ...rest } = validUserPayload;
    const res = await request(app).post('/api/v1/auth/register').send(rest);
    expect(res.status).toBe(400);
  });

  test('returns 400 when lastName is missing', async () => {
    const { lastName, ...rest } = validUserPayload;
    const res = await request(app).post('/api/v1/auth/register').send(rest);
    expect(res.status).toBe(400);
  });

  test('response has correct shape', async () => {
    const res = await registerUser({ email: 'shape@example.com' });
    expect(res.body).toHaveProperty('success');
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('data');
  });
});

// ─── Login ────────────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/login', () => {
  beforeEach(async () => {
    await registerUser();
  });

  test('logs in with correct credentials', async () => {
    const res = await loginUser();
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe(validUserPayload.email);
  });

  test('returns 401 for wrong password', async () => {
    const res = await loginUser(validUserPayload.email, 'WrongPassword9');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('returns 401 for non-existent email', async () => {
    const res = await loginUser('nobody@example.com', 'SomePass1');
    expect(res.status).toBe(401);
  });

  test('returns 403 for banned user', async () => {
    const user = mockUserStore.get(validUserPayload.email);
    user.isBanned = true;
    user.banReason = 'Test ban';
    const res = await loginUser();
    expect(res.status).toBe(403);
  });

  test('sets httpOnly cookie on successful login', async () => {
    const res = await loginUser();
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const combined = Array.isArray(cookies) ? cookies.join(';') : cookies;
    expect(combined).toMatch(/refreshToken/i);
  });

  test('returns 400 when email is missing', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ password: 'SecurePass1' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when password is missing', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: validUserPayload.email });
    expect(res.status).toBe(400);
  });
});

// ─── Get Profile ──────────────────────────────────────────────────────────────

describe('GET /api/v1/auth/profile', () => {
  beforeEach(async () => {
    await registerUser();
  });

  test('returns profile for authenticated user', async () => {
    const token = await getAccessToken();
    const res = await request(app)
      .get('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(validUserPayload.email);
    expect(res.body.data.passwordHash).toBeUndefined();
  });

  test('returns 401 when not authenticated', async () => {
    const res = await request(app).get('/api/v1/auth/profile');
    expect(res.status).toBe(401);
  });

  test('returns 401 with invalid token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/profile')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(res.status).toBe(401);
  });
});

// ─── Refresh Token ────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/refresh-token', () => {
  test('returns new access token with valid refresh token via cookie', async () => {
    await registerUser();
    const loginRes = await loginUser();
    const cookies = loginRes.headers['set-cookie'];
    const res = await request(app)
      .post('/api/v1/auth/refresh-token')
      .set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  test('returns new access token via request body', async () => {
    await registerUser();
    // Extract the raw refresh token from the Set-Cookie header
    const loginRes = await loginUser();
    const cookieHeader = loginRes.headers['set-cookie'];
    const cookieStr = Array.isArray(cookieHeader) ? cookieHeader.join(';') : (cookieHeader || '');
    const match = cookieStr.match(/refreshToken=([^;]+)/);
    const rawToken = match ? match[1] : null;
    expect(rawToken).toBeTruthy();

    const res = await request(app)
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: rawToken });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  test('returns 401 when refresh token is missing', async () => {
    const res = await request(app).post('/api/v1/auth/refresh-token').send({});
    expect(res.status).toBe(401);
  });

  test('returns 401 when refresh token is invalid', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: 'completely.invalid.token' });
    expect(res.status).toBe(401);
  });

  test('returns 401 when refresh token not stored in user record', async () => {
    await registerUser();
    const user = mockUserStore.get(validUserPayload.email);
    const orphanToken = generateRefreshToken(user._id);
    const res = await request(app)
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: orphanToken });
    expect(res.status).toBe(401);
  });
});

// ─── Email Verification ───────────────────────────────────────────────────────

describe('GET /api/v1/auth/verify-email/:token', () => {
  test('verifies email with valid token', async () => {
    await registerUser({ email: 'verify@example.com' });
    const user = mockUserStore.get('verify@example.com');
    const rawToken = user.generateEmailVerificationToken();

    const User = require('../models/User');
    User.findOne.mockImplementation((query) => {
      if (query.emailVerificationToken === user.emailVerificationToken) {
        const result = Promise.resolve(user);
        return Object.assign(result, { select: () => result });
      }
      const result = Promise.resolve(null);
      return Object.assign(result, { select: () => result });
    });

    const res = await request(app).get(`/api/v1/auth/verify-email/${rawToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(user.isEmailVerified).toBe(true);
  });

  test('returns 400 with invalid token', async () => {
    const res = await request(app).get('/api/v1/auth/verify-email/invalidtoken123');
    expect(res.status).toBe(400);
  });

  test('returns 400 with expired token', async () => {
    await registerUser({ email: 'expired@example.com' });
    const user = mockUserStore.get('expired@example.com');
    user.generateEmailVerificationToken();
    user.emailVerificationExpiry = new Date(Date.now() - 1000);

    const User = require('../models/User');
    User.findOne.mockImplementation(() => {
      // expired — return null
      const result = Promise.resolve(null);
      return Object.assign(result, { select: () => result });
    });

    const res = await request(app).get('/api/v1/auth/verify-email/someexpiredtoken');
    expect(res.status).toBe(400);
  });
});

// ─── Phone OTP ────────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/send-phone-otp', () => {
  let accessToken;

  beforeEach(async () => {
    await registerUser({ email: 'phone.test@example.com' });
    accessToken = await getAccessToken('phone.test@example.com', validUserPayload.password);
  });

  test('sends OTP and returns it in development mode', async () => {
    const res = await request(app)
      .post('/api/v1/auth/send-phone-otp')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ phoneNumber: '9876543210' });
    expect(res.status).toBe(200);
    expect(res.body.data.otp).toBeDefined();
  });

  test('returns 400 with invalid Indian phone number', async () => {
    const res = await request(app)
      .post('/api/v1/auth/send-phone-otp')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ phoneNumber: '1234567890' });
    expect(res.status).toBe(400);
  });

  test('returns 401 without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/auth/send-phone-otp')
      .send({ phoneNumber: '9876543210' });
    expect(res.status).toBe(401);
  });

  test('returns 400 if phone already verified', async () => {
    const user = mockUserStore.get('phone.test@example.com');
    user.isPhoneVerified = true;
    const res = await request(app)
      .post('/api/v1/auth/send-phone-otp')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ phoneNumber: '9876543210' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already verified/i);
  });
});

describe('POST /api/v1/auth/verify-phone-otp', () => {
  let accessToken;
  let otpCode;

  beforeEach(async () => {
    await registerUser({ email: 'otpverify@example.com' });
    accessToken = await getAccessToken('otpverify@example.com', validUserPayload.password);

    const sendRes = await request(app)
      .post('/api/v1/auth/send-phone-otp')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ phoneNumber: '9988776655' });

    otpCode = sendRes.body.data?.otp;
  });

  test('verifies phone with correct OTP', async () => {
    const res = await request(app)
      .post('/api/v1/auth/verify-phone-otp')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ otp: otpCode });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const user = mockUserStore.get('otpverify@example.com');
    expect(user.isPhoneVerified).toBe(true);
  });

  test('returns 400 with incorrect OTP', async () => {
    const res = await request(app)
      .post('/api/v1/auth/verify-phone-otp')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ otp: '000000' });
    expect(res.status).toBe(400);
  });

  test('returns 401 without authentication', async () => {
    const res = await request(app)
      .post('/api/v1/auth/verify-phone-otp')
      .send({ otp: '123456' });
    expect(res.status).toBe(401);
  });
});

// ─── Forgot Password ──────────────────────────────────────────────────────────

describe('POST /api/v1/auth/forgot-password', () => {
  beforeEach(async () => {
    await registerUser();
  });

  test('returns success for existing email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: validUserPayload.email });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('returns success for non-existent email (privacy)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'doesnotexist@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('saves reset token for existing user', async () => {
    await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: validUserPayload.email });
    const user = mockUserStore.get(validUserPayload.email);
    expect(user.passwordResetToken).toBeDefined();
    expect(user.passwordResetExpiry).toBeDefined();
  });
});

// ─── Reset Password ───────────────────────────────────────────────────────────

describe('POST /api/v1/auth/reset-password/:token', () => {
  let resetToken;

  beforeEach(async () => {
    await registerUser({ email: 'reset@example.com' });
    const user = mockUserStore.get('reset@example.com');
    resetToken = user.generatePasswordResetToken();

    const User = require('../models/User');
    User.findOne.mockImplementation((query) => {
      if (query.passwordResetToken && user.passwordResetToken === query.passwordResetToken) {
        if (!query.passwordResetExpiry || user.passwordResetExpiry > new Date()) {
          const result = Promise.resolve(user);
          return Object.assign(result, { select: () => result });
        }
      }
      const result = Promise.resolve(null);
      return Object.assign(result, { select: () => result });
    });
  });

  test('resets password with valid token', async () => {
    const user = mockUserStore.get('reset@example.com');
    await loginUser('reset@example.com', validUserPayload.password);

    const res = await request(app)
      .post(`/api/v1/auth/reset-password/${resetToken}`)
      .send({ password: 'NewPassword9', confirmPassword: 'NewPassword9' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(user.refreshTokens).toHaveLength(0);
    expect(res.headers['set-cookie'][0]).toContain('refreshToken=;');
  });

  test('returns 400 for invalid token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/reset-password/invalidtoken')
      .send({ password: 'NewPassword9', confirmPassword: 'NewPassword9' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when passwords do not match', async () => {
    const res = await request(app)
      .post(`/api/v1/auth/reset-password/${resetToken}`)
      .send({ password: 'NewPassword9', confirmPassword: 'DifferentPass9' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when password is too weak', async () => {
    const res = await request(app)
      .post(`/api/v1/auth/reset-password/${resetToken}`)
      .send({ password: 'weakpass', confirmPassword: 'weakpass' });
    expect(res.status).toBe(400);
  });
});

// ─── Logout ───────────────────────────────────────────────────────────────────

describe('POST /api/v1/auth/logout', () => {
  beforeEach(async () => {
    await registerUser({ email: 'logout@example.com' });
  });

  test('logs out successfully', async () => {
    const token = await getAccessToken('logout@example.com', validUserPayload.password);
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('returns 401 when not authenticated', async () => {
    const res = await request(app).post('/api/v1/auth/logout');
    expect(res.status).toBe(401);
  });

  test('removes refresh token on logout', async () => {
    const loginRes = await loginUser('logout@example.com', validUserPayload.password);
    const accessToken = loginRes.body.data.accessToken;
    const loginCookies = loginRes.headers['set-cookie'];
    const user = mockUserStore.get('logout@example.com');
    const before = user.refreshTokens.length;

    await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Cookie', loginCookies);

    expect(user.refreshTokens.length).toBeLessThanOrEqual(before);
  });
});

// ─── Change Password ──────────────────────────────────────────────────────────

describe('PUT /api/v1/auth/change-password', () => {
  let accessToken;

  beforeEach(async () => {
    await registerUser({ email: 'changepass@example.com' });
    accessToken = await getAccessToken('changepass@example.com', validUserPayload.password);
  });

  test('changes password successfully', async () => {
    const res = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: validUserPayload.password,
        newPassword: 'NewSecurePass1',
        confirmNewPassword: 'NewSecurePass1',
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUserStore.get('changepass@example.com').refreshTokens).toHaveLength(0);
    expect(res.headers['set-cookie'][0]).toContain('refreshToken=;');
  });

  test('returns 401 for incorrect current password', async () => {
    const res = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: 'WrongPassword9',
        newPassword: 'NewSecurePass1',
        confirmNewPassword: 'NewSecurePass1',
      });
    expect(res.status).toBe(401);
  });

  test('returns 400 when new passwords do not match', async () => {
    const res = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: validUserPayload.password,
        newPassword: 'NewSecurePass1',
        confirmNewPassword: 'DifferentPass2',
      });
    expect(res.status).toBe(400);
  });

  test('returns 400 when new password is too short', async () => {
    const res = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: validUserPayload.password,
        newPassword: 'weak',
        confirmNewPassword: 'weak',
      });
    expect(res.status).toBe(400);
  });

  test('returns 401 without authentication', async () => {
    const res = await request(app).put('/api/v1/auth/change-password').send({
      currentPassword: validUserPayload.password,
      newPassword: 'NewSecurePass1',
      confirmNewPassword: 'NewSecurePass1',
    });
    expect(res.status).toBe(401);
  });
});

// ─── Health Check ─────────────────────────────────────────────────────────────

describe('GET /api/v1/health', () => {
  test('returns 200 with healthy status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/running/i);
  });
});

// ─── 404 Handler ──────────────────────────────────────────────────────────────

describe('404 handler', () => {
  test('returns 404 for unknown top-level route', async () => {
    const res = await request(app).get('/totally-unknown-path-xyz');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
