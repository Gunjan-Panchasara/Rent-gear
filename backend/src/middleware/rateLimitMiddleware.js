'use strict';

const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const redisClient = require('../config/redisClient');

// Use Redis store when a real Redis client is available, otherwise use default memory store
function makeStore(prefix) {
  // MockRedisClient does not have sendCommand, so only use RedisStore with real ioredis
  if (redisClient.constructor.name === 'Redis') {
    return new RedisStore({
      sendCommand: (...args) => redisClient.call(...args),
      prefix,
    });
  }
  return undefined; // falls back to in-memory (development / test)
}

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore('rl:general:'),
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 1 minute.',
    timestamp: new Date().toISOString(),
  },
  skip: () => process.env.NODE_ENV === 'test',
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore('rl:auth:'),
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
    timestamp: new Date().toISOString(),
  },
  skip: () => process.env.NODE_ENV === 'test',
});

const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore('rl:otp:'),
  message: {
    success: false,
    message: 'Too many OTP requests. Please try again after 1 hour.',
    timestamp: new Date().toISOString(),
  },
  skip: () => process.env.NODE_ENV === 'test',
});

module.exports = { generalLimiter, authLimiter, otpLimiter };
