'use strict';

const mongoose = require('mongoose');

beforeAll(async () => {
  if (process.env.USE_MOCK_DB === 'true') {
    // No real MongoDB — skip connection; model-level tests use Jest mocks
    return;
  }
  const mongoUri = global.__MONGO_URI__ || process.env.MONGODB_URI;
  if (mongoUri && mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }
});

afterEach(async () => {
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
