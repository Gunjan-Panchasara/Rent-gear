'use strict';

module.exports = async function globalSetup() {
  // Attempt to use mongodb-memory-server when available (requires network to download binary).
  // Fall back gracefully to a stub so tests can still run in air-gapped CI environments.
  try {
    // Temporarily suppress stderr noise from the download failure
    const originalStderr = process.stderr.write.bind(process.stderr);
    process.stderr.write = () => true;
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongoServer = await MongoMemoryServer.create().catch((err) => { throw err; });
    process.stderr.write = originalStderr;
    const mongoUri = mongoServer.getUri();
    process.env.MONGODB_URI = mongoUri;
    global.__MONGO_SERVER__ = mongoServer;
    global.__MONGO_URI__ = mongoUri;
  } catch {
    // No binary available — tests will use Jest model mocking instead
    global.__MONGO_SERVER__ = null;
    global.__MONGO_URI__ = null;
    process.env.USE_MOCK_DB = 'true';
  }
};
