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
const returnReminderQueue = createQueue('return-reminder');
const reviewRequestQueue = createQueue('review-request');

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

function registerReturnReminderProcessor() {
  returnReminderQueue.process(async (job) => {
    const { rentalId, renterEmail, renterPhone, itemTitle, returnDate } = job.data;
    logger.info(`Sending return reminder for rental ${rentalId}`);

    const { sendEmail } = require('../services/emailService');
    const dateStr = new Date(returnDate).toDateString();
    await sendEmail({
      to: renterEmail,
      subject: `Return Reminder: "${itemTitle}" due tomorrow`,
      html: `<h1>Return Reminder</h1><p>Please return <strong>${itemTitle}</strong> by <strong>${dateStr}</strong>.</p>`,
    });

    if (renterPhone) {
      const { sendReturnReminderSms } = require('../services/smsService');
      await sendReturnReminderSms(renterPhone, itemTitle, returnDate);
    }
  });
}

function registerReviewRequestProcessor() {
  reviewRequestQueue.process(async (job) => {
    const { rentalId, renterEmail, ownerEmail, itemTitle } = job.data;
    logger.info(`Sending review request for rental ${rentalId}`);

    const { sendEmail } = require('../services/emailService');
    const reviewBody = `<h1>How was your rental?</h1><p>Please rate your experience with <strong>${itemTitle}</strong>.</p>`;
    await Promise.all([
      sendEmail({ to: renterEmail, subject: `Rate your rental: ${itemTitle}`, html: reviewBody }),
      sendEmail({ to: ownerEmail, subject: `Rate your renter: ${itemTitle}`, html: reviewBody }),
    ]);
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
  registerReturnReminderProcessor();
  registerReviewRequestProcessor();

  [emailQueue, smsQueue, notificationQueue, escrowReleaseQueue, invoiceQueue, cleanupQueue, returnReminderQueue, reviewRequestQueue].forEach(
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
  returnReminderQueue,
  reviewRequestQueue,
  initializeQueues,
};
