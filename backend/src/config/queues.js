'use strict';

const logger = require('./logger');

// Bull requires a real Redis connection, so we stub queues in test/no-redis environments
let Queue;
let isRealBull = false;

try {
  if (process.env.NODE_ENV !== 'test' && process.env.REDIS_URL) {
    const cronParser = require('cron-parser');
    if (typeof cronParser.parseExpression !== 'function') {
      // Bull 4 expects this API, which cron-parser 5 replaced.
      cronParser.parseExpression =
        cronParser.CronExpressionParser.parse.bind(cronParser.CronExpressionParser);
    }
    Queue = require('bull');
    isRealBull = true;
  }
} catch {
  // Bull unavailable; use stubs
}

// Minimal in-memory stub that mirrors the Bull API surface used in this project.
// When Redis is unavailable we process email jobs synchronously so emails are
// never silently dropped in development.
class StubQueue {
  constructor(name) {
    this.name = name;
    this._processor = null;
  }

  async add(data, options) {
    logger.debug(`[StubQueue:${this.name}] job queued`, { data, options });
    if (this.name === 'email' && this._processor) {
      // Run the processor immediately in the background
      setImmediate(() =>
        this._processor({ data }).catch((err) =>
          logger.error(`[StubQueue:email] processor error:`, err)
        )
      );
    }
    return { id: `stub-${Date.now()}` };
  }

  process(fn) {
    this._processor = fn;
  }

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
    const { type, to, subject, html, email, token, userId } = job.data;
    const emailService = require('../services/emailService');
    const User = require('../models/User');

    try {
      if (type === 'welcome') {
        const user = await User.findById(userId);
        if (user) {
          await emailService.sendWelcomeEmail(user);
        } else {
          logger.warn(`Email Queue: User not found for welcome email (userId: ${userId})`);
        }
      } else if (type === 'verify_email') {
        const user = await User.findById(userId);
        if (user) {
          await emailService.sendEmailVerificationEmail(user, token);
        } else {
          logger.warn(`Email Queue: User not found for email verification (userId: ${userId})`);
        }
      } else if (type === 'password_reset') {
        const user = await User.findByEmail(email);
        if (user) {
          await emailService.sendPasswordResetEmail(user, token);
        } else {
          logger.warn(`Email Queue: User not found for password reset (email: ${email})`);
        }
      } else {
        // Default plain email behavior
        await emailService.sendEmail({ to, subject, html });
        logger.info(`Email sent to ${to}: ${subject}`);
      }
    } catch (err) {
      logger.error(`Failed to process email job of type ${type || 'default'}:`, err);
      throw err;
    }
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
    const { autoReleaseEscrowPayment } = require('../controllers/paymentController');
    await autoReleaseEscrowPayment(escrowPaymentId);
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
  // Always register the email processor — StubQueue uses it too
  registerEmailProcessor();

  if (!isRealBull) {
    logger.info('Bull queues running in stub mode (no Redis) — emails processed synchronously');
    return;
  }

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
  async closeQueues() {
    const queues = [emailQueue, smsQueue, notificationQueue, escrowReleaseQueue, invoiceQueue, cleanupQueue, returnReminderQueue, reviewRequestQueue];
    await Promise.all(queues.map((q) => (typeof q.close === 'function' ? q.close() : Promise.resolve())));
  },
};
