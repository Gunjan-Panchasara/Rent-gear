'use strict';

const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    bundle: { type: mongoose.Schema.Types.ObjectId, ref: 'Bundle' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalDays: { type: Number, required: true },
    hasInsurance: { type: Boolean, default: false },
    notes: { type: String },
  },
  { timestamps: true }
);

// Validate that exactly one of item or bundle is set
cartItemSchema.pre('validate', function (next) {
  const hasItem = Boolean(this.item);
  const hasBundle = Boolean(this.bundle);

  if (hasItem && hasBundle) {
    return next(new Error('A cart entry cannot have both an item and a bundle'));
  }
  if (!hasItem && !hasBundle) {
    return next(new Error('A cart entry must have either an item or a bundle'));
  }
  next();
});

cartItemSchema.index({ user: 1 });
cartItemSchema.index({ owner: 1 });

module.exports = mongoose.model('CartItem', cartItemSchema);
