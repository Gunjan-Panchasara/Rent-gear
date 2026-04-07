'use strict';

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const {
  createTicket,
  listTickets,
  getTicketById,
  addMessage,
  updateTicket,
} = require('../controllers/supportController');

const { authenticateUser, authorizeRoles } = require('../middleware/authMiddleware');
const { AppError } = require('../middleware/errorMiddleware');

// All support routes require authentication
router.use(authenticateUser);

// Validate ObjectId param
router.param('id', (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid ticket ID', 400));
  }
  next();
});

// User routes
router.get('/', listTickets);
router.post('/', createTicket);
router.get('/:id', getTicketById);
router.post('/:id/message', addMessage);

// Admin-only routes
router.patch('/:id', authorizeRoles('admin'), updateTicket);

module.exports = router;
