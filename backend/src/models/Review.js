'use strict';

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    rental: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    reviewType: {
      type: String,
      enum: ['owner_review_of_renter', 'renter_review_of_owner', 'renter_review_of_item'],
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000 },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Prevent duplicate reviews for same rental + reviewer + type
reviewSchema.index({ rental: 1, reviewer: 1, reviewType: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
