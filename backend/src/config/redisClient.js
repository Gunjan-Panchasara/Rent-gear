'use strict';

const Redis = require('ioredis');
const logger = require('./logger');

// Mock Redis client for testing or when Redis is unavailable
class MockRedisClient {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, exFlag, exSeconds) {
    const entry = { value };
    if (exFlag === 'EX' && exSeconds) {
      entry.expiresAt = Date.now() + exSeconds * 1000;
    }
    this.store.set(key, entry);
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    return 1;
  }

  async exists(key) {
    return this.store.has(key) ? 1 : 0;
  }

  async flushall() {
    this.store.clear();
    return 'OK';
  }

  async flushdb() {
    this.store.clear();
    return 'OK';
  }

  clear() {
    this.store.clear();
  }

  on() {
    return this;
  }
}

let redisClient;

if (process.env.NODE_ENV === 'test' || !process.env.REDIS_URL) {
  redisClient = new MockRedisClient();
  logger.info('Using mock Redis client');
} else {
  redisClient = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
    lazyConnect: true,
  });

  redisClient.on('connect', () => {
    logger.info('Redis connection established');
  });

  redisClient.on('error', (error) => {
    logger.error('Redis connection error:', error);
  });

  redisClient.on('close', () => {
    logger.warn('Redis connection closed');
  });
}

module.exports = redisClient;
