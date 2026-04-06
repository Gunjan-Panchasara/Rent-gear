'use strict';

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const {
  getChatHistory,
  sendMessage,
  markAsRead,
  markRentalMessagesAsRead,
  deleteMessage,
  searchMessages,
} = require('../controllers/messageController');

const { authenticateUser } = require('../middleware/authMiddleware');
const { AppError } = require('../middleware/errorMiddleware');

// All message routes require authentication
router.use(authenticateUser);

// Search across chats
router.get('/search', searchMessages);

// Validate rentalId param
router.param('rentalId', (req, res, next, rentalId) => {
  if (!mongoose.Types.ObjectId.isValid(rentalId)) {
    return next(new AppError('Invalid rental ID', 400));
  }
  next();
});

// Chat history and send message
router.get('/rental/:rentalId', getChatHistory);
router.post('/rental/:rentalId', sendMessage);
router.post('/rental/:rentalId/mark-read', markRentalMessagesAsRead);

// Single message operations
router.post('/:id/read', markAsRead);
router.delete('/:id', deleteMessage);

module.exports = router;
