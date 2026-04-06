'use strict';

const mongoose = require('mongoose');

const escrowPaymentSchema = new mongoose.Schema(
  {
    rental: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental', required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    status: {
      type: String,
      enum: ['pending', 'held', 'released', 'refunded', 'partially_refunded', 'frozen'],
      default: 'pending',
    },
    totalAmountPaid: { type: Number, required: true },
    rentalAmount: { type: Number, required: true },
    depositAmount: { type: Number, default: 0 },
    platformFeeAmount: { type: Number, required: true },
    insuranceFeeAmount: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    ownerPayoutAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    paymentMethod: { type: String },
    paymentWindowMinutes: { type: Number, default: 15 },
    paymentWindowExpiresAt: { type: Date },
    paidAt: { type: Date },
    releasedAt: { type: Date },
    refundedAt: { type: Date },
    frozenAt: { type: Date },
    frozenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    frozenReason: { type: String },
    unfrozenAt: { type: Date },
    unfrozenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String },
    autoReleaseScheduledAt: { type: Date },
    autoReleaseJobId: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EscrowPayment', escrowPaymentSchema);
