'use strict';

const logger = require('./logger');

// Bull requires a real Redis connection, so we stub queues in test/no-redis environments
let Queue;
let isRealBull = false;

try {
  if (process.env.NODE_ENV !== 'test' && process.env.REDIS_URL) {
    Queue = require('bull');
    isRealBull = true;
  }
} catch {
  // Bull unavailable; use stubs
}

// Minimal in-memory stub that mirrors the Bull API surface used in this project
class StubQueue {
  constructor(name) {
    this.name = name;
  }

  async add(data, options) {
    logger.debug(`[StubQueue:${this.name}] job queued`, { data, options });
    return { id: `stub-${Date.now()}` };
  }

  process() {}
  on() {}
}

function createQueue(name) {
  if (isRealBull) {
    return new Queue(name, { redis: process.env.REDIS_URL });
  }
  return new StubQueue(name);
}

const emailQueue = createQueue('email');
const smsQueue = createQueue('sms');
const notificationQueue = createQueue('notification');
const escrowReleaseQueue = createQueue('escrow-release');
const invoiceQueue = createQueue('invoice');
const cleanupQueue = createQueue('cleanup');

function registerEmailProcessor() {
  emailQueue.process(async (job) => {
    const { to, subject, html } = job.data;
    const { sendEmail } = require('../services/emailService');
    await sendEmail({ to, subject, html });
    logger.info(`Email sent to ${to}: ${subject}`);
  });
}

function registerSmsProcessor() {
  smsQueue.process(async (job) => {
    const { phoneNumber, message } = job.data;
    // Twilio integration placeholder; logs in development
    logger.info(`SMS to ${phoneNumber}: ${message}`);
  });
}

function registerNotificationProcessor() {
  notificationQueue.process(async (job) => {
    const { userId, title, body } = job.data;
    logger.info(`Push notification to user ${userId}: ${title} - ${body}`);
  });
}

function registerEscrowReleaseProcessor() {
  escrowReleaseQueue.process(async (job) => {
    const { escrowPaymentId } = job.data;
    logger.info(`Auto-releasing escrow payment: ${escrowPaymentId}`);
    // Actual release logic lives in the payment service
  });
}

function registerInvoiceProcessor() {
  invoiceQueue.process(async (job) => {
    const { rentalId } = job.data;
    logger.info(`Generating invoice for rental: ${rentalId}`);
  });
}

function registerCleanupProcessor() {
  cleanupQueue.process(async (job) => {
    logger.info('Running scheduled cleanup job', job.data);
  });
}

function initializeQueues() {
  if (!isRealBull) {
    logger.info('Bull queues running in stub mode (no Redis)');
    return;
  }

  registerEmailProcessor();
  registerSmsProcessor();
  registerNotificationProcessor();
  registerEscrowReleaseProcessor();
  registerInvoiceProcessor();
  registerCleanupProcessor();

  [emailQueue, smsQueue, notificationQueue, escrowReleaseQueue, invoiceQueue, cleanupQueue].forEach(
    (queue) => {
      queue.on('failed', (job, error) => {
        logger.error(`Queue [${queue.name}] job ${job.id} failed:`, error);
      });
    }
  );

  logger.info('Bull queues initialized');
}

module.exports = {
  emailQueue,
  smsQueue,
  notificationQueue,
  escrowReleaseQueue,
  invoiceQueue,
  cleanupQueue,
  initializeQueues,
};
