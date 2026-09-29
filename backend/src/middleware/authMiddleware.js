'use strict';

const User = require('../models/User');
const { AppError } = require('./errorMiddleware');
const { verifyAccessToken } = require('../utils/tokenUtils');
const redisClient = require('../config/redisClient');

// ─── L1 In-Process Cache (per worker, lives in RAM) ──────────────────────────
// Sits in front of Redis. A Map lookup takes 0.0002ms vs Redis 0.6ms.
// TTL: 30 seconds — short enough that bans/deactivations propagate quickly.
const L1_TTL_MS = 30 * 1000;
const l1Cache = new Map();

function l1Get(key) {
  const entry = l1Cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { l1Cache.delete(key); return null; }
  return entry.value;
}

function l1Set(key, value) {
  l1Cache.set(key, { value, expiresAt: Date.now() + L1_TTL_MS });
}

// Prevent unbounded memory growth — evict oldest entries when cache exceeds 5000 users
function l1Evict() {
  if (l1Cache.size > 5000) {
    const firstKey = l1Cache.keys().next().value;
    l1Cache.delete(firstKey);
  }
}

// ─── Cache Invalidation (called after user state mutations) ──────────────────
async function clearAuthCache(userId) {
  if (userId) {
    const cacheKey = `user:${userId}`;
    l1Cache.delete(cacheKey);
    await redisClient.del(cacheKey);
  } else {
    // Clear all
    l1Cache.clear();
    if (typeof redisClient.flushdb === 'function') await redisClient.flushdb();
  }
}

function clearAllAuthCache() {
  l1Cache.clear();
  if (typeof redisClient.flushdb === 'function') return redisClient.flushdb();
  return Promise.resolve();
}

// ─── authenticateUser ─────────────────────────────────────────────────────────
async function authenticateUser(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required', 401));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    const cacheKey = `user:${decoded.userId}`;

    // Layer 1 — in-process Map (0.0002ms)
    const l1User = l1Get(cacheKey);
    if (l1User) {
      req.user = l1User;
      return next();
    }

    // Layer 2 — Redis (0.6ms)
    const redisUser = await redisClient.get(cacheKey);
    if (redisUser) {
      const parsed = JSON.parse(redisUser);
      l1Set(cacheKey, parsed);
      l1Evict();
      req.user = parsed;
      return next();
    }

    // Layer 3 — MongoDB (2-5ms) — only on first request per user per 5 min
    const user = await User.findById(decoded.userId).select('+refreshTokens');
    if (!user)          return next(new AppError('User no longer exists', 401));
    if (!user.isActive) return next(new AppError('Your account has been deactivated', 401));
    if (user.isBanned)  return next(new AppError('Your account has been suspended', 403));

    const userToCache = {
      _id:               user._id,
      firstName:         user.firstName,
      lastName:          user.lastName,
      email:             user.email,
      role:              user.role,
      isActive:          user.isActive,
      isBanned:          user.isBanned,
      isEmailVerified:   user.isEmailVerified,
      isPhoneVerified:   user.isPhoneVerified,
      verificationLevel: user.verificationLevel,
      trustScore:        user.trustScore,
      profilePicture:    user.profilePicture,
    };

    // Write to both layers
    await redisClient.set(cacheKey, JSON.stringify(userToCache), 'EX', 300);
    l1Set(cacheKey, userToCache);
    l1Evict();

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError')  return next(new AppError('Invalid authentication token', 401));
    if (error.name === 'TokenExpiredError')  return next(new AppError('Authentication token has expired', 401));
    next(error);
  }
}

// ─── optionalAuth ─────────────────────────────────────────────────────────────
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyAccessToken(token);
    const cacheKey = `user:${decoded.userId}`;

    const l1User = l1Get(cacheKey);
    if (l1User) { req.user = l1User; return next(); }

    const redisUser = await redisClient.get(cacheKey);
    if (redisUser) {
      const parsed = JSON.parse(redisUser);
      l1Set(cacheKey, parsed);
      req.user = parsed;
      return next();
    }

    const user = await User.findById(decoded.userId);
    if (user && user.isActive && !user.isBanned) req.user = user;
  } catch {
    // Invalid token — proceed without user
  }
  next();
}

// ─── Role & Verification Guards ───────────────────────────────────────────────
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!allowedRoles.includes(req.user.role)) return next(new AppError('You do not have permission to perform this action', 403));
    next();
  };
}

function requireEmailVerification(req, res, next) {
  if (!req.user) return next(new AppError('Authentication required', 401));
  if (!req.user.isEmailVerified) return next(new AppError('Please verify your email address to continue', 403));
  next();
}

function requirePhoneVerification(req, res, next) {
  if (!req.user) return next(new AppError('Authentication required', 401));
  if (!req.user.isPhoneVerified) return next(new AppError('Please verify your phone number to continue', 403));
  next();
}

module.exports = {
  authenticateUser,
  optionalAuth,
  authorizeRoles,
  requireEmailVerification,
  requirePhoneVerification,
  clearAuthCache,
  clearAllAuthCache,
};
