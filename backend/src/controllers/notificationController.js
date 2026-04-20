'use strict';

const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const logger = require('../config/logger');

const MAX_FCM_TOKENS_PER_USER = 20;

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// ─── Get user's notifications ─────────────────────────────────────────────────

async function getNotifications(req, res, next) {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20, unreadOnly } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { user: userId };
    if (unreadOnly === 'true') filter.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ user: userId, isRead: false }),
    ]);

    return sendSuccess(res, 200, 'Notifications retrieved', {
      notifications,
      unreadCount,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Mark a single notification as read ──────────────────────────────────────

async function markNotificationRead(req, res, next) {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid notification ID', 400));
    }

    const notification = await Notification.findById(id);
    if (!notification) return next(new AppError('Notification not found', 404));

    if (String(notification.user) !== String(userId)) {
      return next(new AppError('You can only update your own notifications', 403));
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    }

    return sendSuccess(res, 200, 'Notification marked as read', {
      notificationId: notification._id,
      isRead: notification.isRead,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Mark all notifications as read ──────────────────────────────────────────

async function markAllNotificationsRead(req, res, next) {
  try {
    const userId = req.user._id;

    const result = await Notification.updateMany(
      { user: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    logger.info(`Marked ${result.modifiedCount} notifications read for user ${userId}`);

    return sendSuccess(res, 200, 'All notifications marked as read', {
      updatedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Delete a notification ────────────────────────────────────────────────────

async function deleteNotification(req, res, next) {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid notification ID', 400));
    }

    const notification = await Notification.findById(id);
    if (!notification) return next(new AppError('Notification not found', 404));

    if (String(notification.user) !== String(userId)) {
      return next(new AppError('You can only delete your own notifications', 403));
    }

    await notification.deleteOne();

    return sendSuccess(res, 200, 'Notification deleted', { notificationId: id });
  } catch (error) {
    next(error);
  }
}

// ─── Get unread count ─────────────────────────────────────────────────────────

async function getUnreadCount(req, res, next) {
  try {
    const userId = req.user._id;
    const count = await Notification.countDocuments({ user: userId, isRead: false });
    return sendSuccess(res, 200, 'Unread notification count', { unreadCount: count });
  } catch (error) {
    next(error);
  }
}

// ─── Firebase Cloud Messaging (device token) ─────────────────────────────────

async function registerFcmToken(req, res, next) {
  try {
    const userId = req.user._id;
    const { token, userAgent } = req.body;

    await User.updateMany(
      { 'fcmDeviceTokens.token': token, _id: { $ne: userId } },
      { $pull: { fcmDeviceTokens: { token } } }
    );

    const user = await User.findById(userId);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const existingIdx = user.fcmDeviceTokens.findIndex((entry) => entry.token === token);
    if (existingIdx >= 0) {
      user.fcmDeviceTokens[existingIdx].createdAt = new Date();
      if (userAgent) {
        user.fcmDeviceTokens[existingIdx].userAgent = userAgent;
      }
    } else {
      user.fcmDeviceTokens.push({
        token,
        userAgent: userAgent || '',
        createdAt: new Date(),
      });
    }

    if (user.fcmDeviceTokens.length > MAX_FCM_TOKENS_PER_USER) {
      user.fcmDeviceTokens = user.fcmDeviceTokens.slice(-MAX_FCM_TOKENS_PER_USER);
    }

    await user.save({ validateModifiedOnly: true });
    logger.info(`FCM token registered for user ${userId}`);

    return sendSuccess(res, 200, 'Push notification token saved', {
      tokenCount: user.fcmDeviceTokens.length,
    });
  } catch (error) {
    next(error);
  }
}

async function unregisterFcmToken(req, res, next) {
  try {
    const userId = req.user._id;
    const { token } = req.body;

    const result = await User.updateOne(
      { _id: userId },
      { $pull: { fcmDeviceTokens: { token } } }
    );

    logger.info(`FCM token removed for user ${userId}, modified=${result.modifiedCount}`);

    return sendSuccess(res, 200, 'Push notification token removed', null);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getUnreadCount,
  registerFcmToken,
  unregisterFcmToken,
};
