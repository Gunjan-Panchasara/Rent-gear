'use strict';

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getUnreadCount,
  registerFcmToken,
  unregisterFcmToken,
} = require('../controllers/notificationController');

const { authenticateUser } = require('../middleware/authMiddleware');
const { AppError } = require('../middleware/errorMiddleware');
const { validateRequest, fcmTokenRegisterValidation, fcmTokenUnregisterValidation } = require('../middleware/validationMiddleware');

// All notification routes require authentication
router.use(authenticateUser);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.post('/mark-all-read', markAllNotificationsRead);

router.post('/fcm-token', fcmTokenRegisterValidation, validateRequest, registerFcmToken);
router.delete('/fcm-token', fcmTokenUnregisterValidation, validateRequest, unregisterFcmToken);

// Validate id param
router.param('id', (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid notification ID', 400));
  }
  next();
});

router.post('/:id/read', markNotificationRead);
router.delete('/:id', deleteNotification);

module.exports = router;
