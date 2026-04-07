'use strict';

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const {
  createReview,
  getReviews,
  getReviewById,
  getReviewsByRental,
} = require('../controllers/reviewController');

const { authenticateUser } = require('../middleware/authMiddleware');
const { AppError } = require('../middleware/errorMiddleware');

// Validate ObjectId param for all /:id routes
router.param('id', (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid review ID', 400));
  }
  next();
});

router.param('rentalId', (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid rental ID', 400));
  }
  next();
});

// Public routes (no auth required to read reviews)
router.get('/', getReviews);
router.get('/:id', getReviewById);
router.get('/rental/:rentalId', getReviewsByRental);

// Authenticated routes
router.use(authenticateUser);
router.post('/', createReview);

module.exports = router;
