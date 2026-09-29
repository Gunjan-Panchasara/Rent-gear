'use strict';

const mongoose = require('mongoose');

beforeAll(async () => {
  if (process.env.USE_MOCK_DB === 'true') {
    return;
  }
  const mongoUri = global.__MONGO_URI__ || process.env.MONGODB_URI;
  if (mongoUri && mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }
});

beforeEach(async () => {
  try {
    const { clearAllAuthCache } = require('../../middleware/authMiddleware');
    await clearAllAuthCache();
  } catch {
    // authMiddleware may not be loaded in all test suites
  }
});

afterEach(async () => {
  try {
    const { clearAllAuthCache } = require('../../middleware/authMiddleware');
    await clearAllAuthCache();
  } catch {
    // authMiddleware may not be loaded in all test suites
  }
  if (process.env.USE_MOCK_DB === 'true') return;
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  if (process.env.USE_MOCK_DB === 'true') return;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});
