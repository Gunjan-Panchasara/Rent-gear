'use strict';

const mongoose = require('mongoose');
const Review = require('../models/Review');
const Rental = require('../models/Rental');
const Item = require('../models/Item');
const User = require('../models/User');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const logger = require('../config/logger');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Statuses that allow reviews to be submitted
const REVIEWABLE_STATUSES = ['item_returned', 'payment_released'];

// ─── Create Review ────────────────────────────────────────────────────────────

async function createReview(req, res, next) {
  try {
    const reviewerId = req.user._id;
    const { rentalId, reviewType, rating, comment } = req.body;

    if (!rentalId || !reviewType || rating === undefined) {
      return next(new AppError('rentalId, reviewType, and rating are required', 400));
    }

    if (!isValidObjectId(rentalId)) {
      return next(new AppError('Invalid rental ID', 400));
    }

    const validReviewTypes = [
      'owner_review_of_renter',
      'renter_review_of_owner',
      'renter_review_of_item',
    ];
    if (!validReviewTypes.includes(reviewType)) {
      return next(new AppError(`reviewType must be one of: ${validReviewTypes.join(', ')}`, 400));
    }

    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return next(new AppError('Rating must be an integer between 1 and 5', 400));
    }

    const rental = await Rental.findById(rentalId).lean();
    if (!rental) return next(new AppError('Rental not found', 404));

    if (!REVIEWABLE_STATUSES.includes(rental.status)) {
      return next(
        new AppError('Reviews can only be submitted after the rental is completed', 400)
      );
    }

    const isRenter = String(rental.renter) === String(reviewerId);
    const isOwner = String(rental.owner) === String(reviewerId);

    if (!isRenter && !isOwner) {
      return next(new AppError('Only the renter or owner of this rental can submit a review', 403));
    }

    // Enforce who can submit which review type
    if (reviewType === 'owner_review_of_renter' && !isOwner) {
      return next(new AppError('Only the owner can submit an owner review of renter', 403));
    }
    if (
      (reviewType === 'renter_review_of_owner' || reviewType === 'renter_review_of_item') &&
      !isRenter
    ) {
      return next(new AppError('Only the renter can submit this review type', 403));
    }

    // Give callers a deterministic response before attempting an insert. The
    // unique schema index remains the race-safe backstop for concurrent calls.
    const existingReview = await Review.exists({
      rental: rentalId,
      reviewer: reviewerId,
      reviewType,
    });
    if (existingReview) {
      return next(new AppError('You have already submitted this type of review for this rental', 409));
    }

    // Determine who/what is being reviewed
    let reviewedUser = null;
    let reviewedItem = null;

    if (reviewType === 'owner_review_of_renter') {
      reviewedUser = rental.renter;
    } else if (reviewType === 'renter_review_of_owner') {
      reviewedUser = rental.owner;
    } else if (reviewType === 'renter_review_of_item') {
      // rental.item is the ObjectId (or populated doc) of the item
      reviewedItem = rental.item && rental.item._id ? rental.item._id : rental.item;
    }

    const review = new Review({
      rental: rentalId,
      reviewer: reviewerId,
      reviewedUser,
      reviewedItem,
      reviewType,
      rating: ratingNum,
      comment: comment || '',
    });

    await review.save();

    // Update average rating on the reviewed entity
    if (reviewedUser) {
      await _updateUserAverageRating(reviewedUser, reviewType);
    }
    if (reviewedItem) {
      await _updateItemAverageRating(reviewedItem);
    }

    logger.info(`Review created by ${reviewerId} for rental ${rentalId} (${reviewType})`);

    return sendSuccess(res, 201, 'Review submitted successfully', { review });
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('You have already submitted this type of review for this rental', 409));
    }
    next(error);
  }
}

// ─── Get Reviews (with filters) ───────────────────────────────────────────────

async function getReviews(req, res, next) {
  try {
    const {
      rentalId,
      reviewedUserId,
      reviewedItemId,
      reviewType,
      page = 1,
      limit = 10,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { isVisible: true };

    if (rentalId) {
      if (!isValidObjectId(rentalId)) return next(new AppError('Invalid rental ID', 400));
      filter.rental = rentalId;
    }
    if (reviewedUserId) {
      if (!isValidObjectId(reviewedUserId)) return next(new AppError('Invalid user ID', 400));
      filter.reviewedUser = reviewedUserId;
    }
    if (reviewedItemId) {
      if (!isValidObjectId(reviewedItemId)) return next(new AppError('Invalid item ID', 400));
      filter.reviewedItem = reviewedItemId;
    }
    if (reviewType) {
      const validReviewTypes = [
        'owner_review_of_renter',
        'renter_review_of_owner',
        'renter_review_of_item',
      ];
      if (!validReviewTypes.includes(reviewType)) {
        return next(new AppError(`reviewType must be one of: ${validReviewTypes.join(', ')}`, 400));
      }
      filter.reviewType = reviewType;
    }

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('reviewer', 'firstName lastName profilePicture')
        .populate('reviewedUser', 'firstName lastName profilePicture')
        .populate('reviewedItem', 'title images')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Review.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Reviews retrieved successfully', {
      reviews,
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

// ─── Get Single Review ────────────────────────────────────────────────────────

async function getReviewById(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid review ID', 400));
    }

    const review = await Review.findById(id)
      .populate('reviewer', 'firstName lastName profilePicture')
      .populate('reviewedUser', 'firstName lastName profilePicture')
      .populate('reviewedItem', 'title images')
      .lean();

    if (!review) return next(new AppError('Review not found', 404));
    if (!review.isVisible) return next(new AppError('Review not found', 404));

    return sendSuccess(res, 200, 'Review retrieved', { review });
  } catch (error) {
    next(error);
  }
}

// ─── Get Reviews for a Rental ─────────────────────────────────────────────────

async function getReviewsByRental(req, res, next) {
  try {
    const { rentalId } = req.params;

    if (!isValidObjectId(rentalId)) {
      return next(new AppError('Invalid rental ID', 400));
    }

    const reviews = await Review.find({ rental: rentalId, isVisible: true })
      .populate('reviewer', 'firstName lastName profilePicture')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, 200, 'Reviews for rental retrieved', { reviews });
  } catch (error) {
    next(error);
  }
}

// ─── Private helpers ──────────────────────────────────────────────────────────

async function _updateUserAverageRating(userId, reviewType) {
  try {
    const reviews = await Review.find({
      reviewedUser: userId,
      reviewType,
      isVisible: true,
    }).lean();

    if (reviews.length === 0) return;

    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    const updateField =
      reviewType === 'owner_review_of_renter'
        ? { averageRatingAsRenter: avg }
        : { averageRatingAsOwner: avg };

    await User.findByIdAndUpdate(userId, updateField);
  } catch {
    // Non-critical — log but don't fail the request
    logger.warn(`Failed to update average rating for user ${userId}`);
  }
}

async function _updateItemAverageRating(itemId) {
  try {
    const reviews = await Review.find({
      reviewedItem: itemId,
      reviewType: 'renter_review_of_item',
      isVisible: true,
    }).lean();

    if (reviews.length === 0) return;

    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await Item.findByIdAndUpdate(itemId, { averageRating: avg, totalReviews: reviews.length });
  } catch {
    logger.warn(`Failed to update average rating for item ${itemId}`);
  }
}

module.exports = {
  createReview,
  getReviews,
  getReviewById,
  getReviewsByRental,
};
