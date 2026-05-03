'use strict';

const Notification = require('../models/Notification');
const { emailQueue, smsQueue } = require('../config/queues');
const { sendPushToUser } = require('./fcmService');
const logger = require('../config/logger');

async function createNotification({
  user,
  title,
  body,
  type,
  relatedRental = null,
  relatedItem = null,
  relatedTicket = null,
  channels = { email: false, sms: false, push: false },
  metadata = null,
}) {
  try {
    const notification = await Notification.create({
      user,
      title,
      body,
      type,
      relatedRental,
      relatedItem,
      relatedTicket,
      channels,
      metadata,
    });

    // 1. Send Email
    if (channels.email && metadata?.userEmail) {
      await emailQueue.add({
        to: metadata.userEmail,
        subject: title,
        html: `<p>${body}</p>`,
      });
    }

    // 2. Send SMS
    if (channels.sms && metadata?.phoneNumber) {
      await smsQueue.add({
        phoneNumber: metadata.phoneNumber,
        message: `${title}: ${body}`,
      });
    }

    const userId = user._id || user;

    // 3. Send Push Notification
    if (channels.push) {
      await sendPushToUser(userId, {
        title,
        body,
        data: {
          type,
          relatedRental: relatedRental ? String(relatedRental) : '',
          relatedItem: relatedItem ? String(relatedItem) : '',
        },
      });
    }

    logger.debug(`Notification created for user ${userId}: ${title}`);
    return notification;
  } catch (error) {
    logger.error('Failed to create notification:', error);
    throw error;
  }
}

module.exports = { createNotification };
