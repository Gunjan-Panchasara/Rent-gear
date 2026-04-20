'use strict';

const logger = require('../config/logger');
const { getFirebaseMessaging } = require('../config/firebaseAdmin');
const User = require('../models/User');

/**
 * Send a web push to all FCM tokens registered for a user.
 * Prunes invalid / expired tokens from the user document.
 */
async function sendPushToUser(userId, { title, body, data = {} }) {
  const user = await User.findById(userId);
  if (!user || !user.fcmDeviceTokens?.length) {
    return { sent: 0, skipped: 'no_tokens' };
  }

  const tokens = [...new Set(user.fcmDeviceTokens.map((t) => t.token).filter(Boolean))];
  if (!tokens.length) {
    return { sent: 0, skipped: 'no_tokens' };
  }

  let messaging;
  try {
    messaging = getFirebaseMessaging();
  } catch (err) {
    logger.error('FCM: Firebase Messaging not available:', err.message || err);
    return { sent: 0, error: 'messaging_unavailable' };
  }

  const stringData = {};
  for (const [key, value] of Object.entries(data)) {
    stringData[key] = value == null ? '' : String(value);
  }

  try {
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: stringData,
    });

    logger.info(
      `FCM user ${userId}: success=${response.successCount} failure=${response.failureCount}`
    );

    const invalidTokens = new Set();
    response.responses.forEach((resp, idx) => {
      if (resp.success) return;
      const code = resp.error?.code;
      if (
        code === 'messaging/invalid-registration-token' ||
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-argument'
      ) {
        invalidTokens.add(tokens[idx]);
      }
    });

    if (invalidTokens.size > 0) {
      user.fcmDeviceTokens = user.fcmDeviceTokens.filter((t) => !invalidTokens.has(t.token));
      await user.save({ validateModifiedOnly: true });
      logger.info(`FCM: removed ${invalidTokens.size} invalid token(s) for user ${userId}`);
    }

    return { sent: response.successCount, failed: response.failureCount };
  } catch (err) {
    logger.error('FCM sendEachForMulticast failed:', err.message || err);
    return { sent: 0, error: err.message };
  }
}

module.exports = { sendPushToUser };
