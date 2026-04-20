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

// Minimal in-memory stub that mirrors the Bull API surface used in this project.
// For email jobs, it processes them immediately so emails work without Redis.
class StubQueue {
  constructor(name) {
    this.name = name;
    this._processor = null;
  }

  async add(data, options) {
    logger.debug(`[StubQueue:${this.name}] job queued`, { data, options });

    // If this is the email queue, process the job directly
    if (this.name === 'email') {
      try {
        await processEmailJobDirect(data);
      } catch (err) {
        logger.error(`[StubQueue:email] direct processing failed:`, err);
      }
    }

    if (this.name === 'notification') {
      try {
        await processNotificationJobDirect(data);
      } catch (err) {
        logger.error(`[StubQueue:notification] direct processing failed:`, err);
      }
    }

    return { id: `stub-${Date.now()}` };
  }

  process() {}
  on() {}
}

/**
 * Process an email job directly (used when Redis/Bull is not available).
 * Understands typed jobs from controllers (welcome, verify_email, password_reset)
 * as well as raw { to, subject, html } jobs.
 */
async function processEmailJobDirect(data) {
  const {
    sendEmail,
    sendWelcomeEmail,
    sendEmailVerificationEmail,
    sendPasswordResetEmail,
  } = require('../services/emailService');
  const User = require('../models/User');

  switch (data.type) {
    case 'welcome': {
      const user = await User.findById(data.userId);
      if (user) await sendWelcomeEmail(user);
      break;
    }
    case 'verify_email': {
      const user = data.userId ? await User.findById(data.userId) : { firstName: data.firstName, email: data.email };
      if (user) await sendEmailVerificationEmail(user, data.token);
      break;
    }
    case 'password_reset': {
      const user = { firstName: data.firstName, email: data.email };
      await sendPasswordResetEmail(user, data.token);
      break;
    }
    default: {
      // Raw { to, subject, html } job
      if (data.to && data.subject && data.html) {
        await sendEmail(data);
      } else {
        logger.warn(`[StubQueue:email] Unknown email job type:`, data);
      }
    }
  }
}

async function processNotificationJobDirect(data) {
  if (data.type === 'push' && data.userId) {
    const { sendPushToUser } = require('../services/fcmService');
    await sendPushToUser(data.userId, {
      title: data.title,
      body: data.body,
      data: data.data || {},
    });
    return;
  }
  const { userId, title, body } = data;
  logger.info(`Notification job user ${userId}: ${title} — ${body}`);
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
    const data = job.data;
    const {
      sendEmail,
      sendWelcomeEmail,
      sendEmailVerificationEmail,
      sendPasswordResetEmail,
    } = require('../services/emailService');
    const User = require('../models/User');

    switch (data.type) {
      case 'welcome': {
        const user = await User.findById(data.userId);
        if (user) await sendWelcomeEmail(user);
        logger.info(`Welcome email sent to user ${data.userId}`);
        break;
      }
      case 'verify_email': {
        const user = data.userId ? await User.findById(data.userId) : { firstName: data.firstName, email: data.email };
        if (user) await sendEmailVerificationEmail(user, data.token);
        logger.info(`Verification email sent to ${data.email}`);
        break;
      }
      case 'password_reset': {
        const user = { firstName: data.firstName, email: data.email };
        await sendPasswordResetEmail(user, data.token);
        logger.info(`Password reset email sent to ${data.email}`);
        break;
      }
      default: {
        // Raw { to, subject, html } job
        if (data.to && data.subject && data.html) {
          await sendEmail(data);
          logger.info(`Email sent to ${data.to}: ${data.subject}`);
        } else {
          logger.warn(`Unknown email job type:`, data);
        }
      }
    }
  });
}

function registerSmsProcessor() {
  smsQueue.process(async (job) => {
    const { phoneNumber, message } = job.data;
    // SMS queue placeholder; phone OTP is handled via Firebase Phone Auth from the client
    logger.info(`SMS to ${phoneNumber}: ${message}`);
  });
}

function registerNotificationProcessor() {
  notificationQueue.process(async (job) => {
    await processNotificationJobDirect(job.data);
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
