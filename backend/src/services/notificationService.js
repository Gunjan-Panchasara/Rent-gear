'use strict';

const Notification = require('../models/Notification');
const { emailQueue, smsQueue, notificationQueue } = require('../config/queues');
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

    if (channels.email && metadata?.userEmail) {
      await emailQueue.add({
        to: metadata.userEmail,
        subject: title,
        html: `<p>${body}</p>`,
      });
    }

    if (channels.sms && metadata?.phoneNumber) {
      await smsQueue.add({
        phoneNumber: metadata.phoneNumber,
        message: `${title}: ${body}`,
      });
    }

    if (channels.push) {
      await notificationQueue.add({
        type: 'push',
        userId: notification.user.toString(),
        title,
        body,
        data: {
          notificationId: notification._id.toString(),
          type,
          ...(metadata?.pushData && typeof metadata.pushData === 'object' ? metadata.pushData : {}),
        },
      });
    }

    logger.debug(`Notification created for user ${user}: ${title}`);
    return notification;
  } catch (error) {
    logger.error('Failed to create notification:', error);
    throw error;
  }
}

module.exports = { createNotification };
