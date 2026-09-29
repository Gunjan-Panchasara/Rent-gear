'use strict';

const mongoose = require('mongoose');

const payoutBreakdownSchema = new mongoose.Schema(
  {
    ownerReceives: { type: Number, default: 0 },
    renterReceives: { type: Number, default: 0 },
    platformReceives: { type: Number, default: 0 },
    insurancePoolReceives: { type: Number, default: 0 },
    damageDeducted: { type: Number, default: 0 },
    damageCoveredByInsurance: { type: Boolean, default: false },
  },
  { _id: false }
);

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
      enum: ['pending', 'authorized', 'captured', 'held', 'released', 'refunded', 'partially_refunded', 'frozen'],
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
    cancellationWindowOpen: { type: Boolean, default: false },
    cancellationWindowExpiresAt: { type: Date },
    paymentWindowMinutes: { type: Number, default: 15 },
    paymentWindowExpiresAt: { type: Date },
    refundStatus: {
      type: String,
      enum: ['not_applicable', 'pending', 'processed', 'failed'],
      default: 'not_applicable',
    },
    refundInitiatedAt: { type: Date },
    refundTransactionId: { type: String },
    payoutBreakdown: { type: payoutBreakdownSchema, default: () => ({}) },
    authorizedAt: { type: Date },
    capturedAt: { type: Date },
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

escrowPaymentSchema.index({ rental: 1 });
escrowPaymentSchema.index({ rental: 1, status: 1 });
escrowPaymentSchema.index({ status: 1 });
escrowPaymentSchema.index({ razorpayOrderId: 1 });
escrowPaymentSchema.index({ razorpayPaymentId: 1 });
escrowPaymentSchema.index({ capturedAt: 1 });

module.exports = mongoose.model('EscrowPayment', escrowPaymentSchema);
