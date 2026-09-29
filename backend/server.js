'use strict';

require('dotenv').config();

const cluster = require('cluster');
const os = require('os');
const logger = require('./src/config/logger');

const NUM_WORKERS = process.env.NODE_ENV === 'development' ? 1 : os.cpus().length;

// ─── Primary Process: spawn one worker per CPU core ──────────────────────────
if (cluster.isPrimary && process.env.NODE_ENV !== 'test') {
  logger.info(`Primary process ${process.pid} started. Spawning ${NUM_WORKERS} workers...`);

  for (let i = 0; i < NUM_WORKERS; i++) {
    cluster.fork();
  }

  // Auto-restart a worker if it crashes
  cluster.on('exit', (worker, code, signal) => {
    logger.warn(`Worker ${worker.process.pid} died (code=${code}, signal=${signal}). Restarting...`);
    cluster.fork();
  });

// ─── Worker Process: run the actual Express server ───────────────────────────
} else {
  const http = require('http');
  const app = require('./src/app');
  const { connectToDatabase } = require('./src/config/database');
  const { initializeSocket } = require('./src/config/socket');
  const { initializeQueues, closeQueues } = require('./src/config/queues');

  const PORT = process.env.PORT || 5000;
  const httpServer = http.createServer(app);

  // Keep-Alive: reuse TCP connections instead of opening a new one per request
  // Saves 1-3ms TCP handshake overhead on every request
  httpServer.keepAliveTimeout = 65000;  // 65s (must be > load balancer timeout)
  httpServer.headersTimeout   = 66000;  // slightly above keepAliveTimeout

  initializeSocket(httpServer);

  async function startServer() {
    try {
      await connectToDatabase();
      initializeQueues();
      httpServer.listen(PORT, () => {
        logger.info(`Worker ${process.pid} running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
      });
    } catch (error) {
      logger.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  function gracefulShutdown(signal) {
    logger.info(`Worker ${process.pid} received ${signal}. Shutting down...`);
    httpServer.close(async () => {
      logger.info(`Worker ${process.pid} HTTP server closed.`);
      try {
        const { closeSocket } = require('./src/config/socket');
        await closeSocket();
        await closeQueues();
        const mongoose = require('mongoose');
        await mongoose.disconnect();
      } catch (err) {
        logger.error('Error during graceful shutdown:', err);
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000);
  }

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT',  () => gracefulShutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Rejection:', reason);
    gracefulShutdown('unhandledRejection');
  });
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    gracefulShutdown('uncaughtException');
  });

  startServer();
}
