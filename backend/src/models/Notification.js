'use strict';

const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'rental_request',
  'rental_accepted',
  'rental_rejected',
  'rental_cancelled',
  'rental_active',
  'payment_received',
  'item_returned',
  'payment_released',
  'dispute_opened',
  'dispute_resolved',
  'review_received',
  'price_drop',
  'otp_verification',
  'welcome',
  'general',
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    relatedRental: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental' },
    relatedItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    relatedTicket: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportTicket' },
    channels: {
      email: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: false },
    },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
