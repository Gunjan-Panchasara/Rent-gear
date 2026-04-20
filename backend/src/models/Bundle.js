'use strict';

const mongoose = require('mongoose');

const bundleItemSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: false }
);

const bundleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdByPlatform: { type: Boolean, default: false },
    items: { type: [bundleItemSchema], default: [] },
    originalTotalPrice: { type: Number, required: true },
    discountPercentage: { type: Number, default: 0, min: 0, max: 50 },
    bundlePrice: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    category: { type: String },
    image: { type: String },
    totalRentals: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bundle', bundleSchema);
