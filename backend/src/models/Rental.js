'use strict';

const mongoose = require('mongoose');
const { generateRentalCode } = require('../utils/generateCode');

const RENTAL_STATUS = [
  'requested',
  'owner_accepted',
  'owner_rejected',
  'awaiting_pickup',
  'cancelled',
  'cancelled_after_payment',
  'item_picked_up',
  'rental_active',
  'item_returned',
  'payment_released',
  'disputed',
];

const pickupReturnLocationSchema = new mongoose.Schema(
  {
    address: { type: String },
    city: { type: String },
    state: { type: String },
    latitude: { type: Number },
    longitude: { type: Number },
  },
  { _id: false }
);

const pickupVerificationSchema = new mongoose.Schema(
  {
    time: { type: Date },
    photos: [{ type: String }],
    itemConditionConfirmed: { type: Boolean, default: false },
    paymentInitiatedAt: { type: Date },
    verifiedByRenter: { type: Boolean, default: false },
    verifiedByOwner: { type: Boolean, default: false },
  },
  { _id: false }
);

const returnVerificationSchema = new mongoose.Schema(
  {
    time: { type: Date },
    photos: [{ type: String }],
    conditionReported: {
      type: String,
      enum: ['same', 'minor_damage', 'major_damage'],
    },
    verifiedByRenter: { type: Boolean, default: false },
    verifiedByOwner: { type: Boolean, default: false },
  },
  { _id: false }
);

const damageDetailsSchema = new mongoose.Schema(
  {
    isReported: { type: Boolean, default: false },
    reportedAt: { type: Date },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    description: { type: String },
    estimatedAmount: { type: Number, default: 0 },
    photos: [{ type: String }],
  },
  { _id: false }
);

const refundDetailsSchema = new mongoose.Schema(
  {
    amount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['not_applicable', 'pending', 'processed', 'failed'],
      default: 'not_applicable',
    },
    razorpayRefundId: { type: String },
    initiatedAt: { type: Date },
    processedAt: { type: Date },
    reason: { type: String },
  },
  { _id: false }
);

const rentalSchema = new mongoose.Schema(
  {
    rentalCode: { type: String, unique: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    bundle: { type: mongoose.Schema.Types.ObjectId, ref: 'Bundle' },
    status: { type: String, enum: RENTAL_STATUS, default: 'requested' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    actualPickupDate: { type: Date },
    actualReturnDate: { type: Date },
    totalDays: { type: Number, required: true },
    rentalAmountPerDay: { type: Number, required: true },
    totalRentalAmount: { type: Number, required: true },
    depositAmount: { type: Number, default: 0 },
    insuranceAmount: { type: Number, default: 0 },
    hasInsurance: { type: Boolean, default: false },
    platformFeeAmount: { type: Number, required: true },
    platformFeeRate: { type: Number, default: 0.10 },
    gstAmount: { type: Number, default: 0 },
    totalAmountCharged: { type: Number, default: 0 },
    ownerPayoutAmount: { type: Number, required: true },
    escrowPayment: { type: mongoose.Schema.Types.ObjectId, ref: 'EscrowPayment' },
    pickupLocation: { type: pickupReturnLocationSchema },
    returnLocation: { type: pickupReturnLocationSchema },
    pickupVerification: { type: pickupVerificationSchema, default: () => ({}) },
    returnVerification: { type: returnVerificationSchema, default: () => ({}) },
    damageDetails: { type: damageDetailsSchema, default: () => ({}) },
    refundDetails: { type: refundDetailsSchema, default: () => ({}) },
    renterNotes: { type: String },
    ownerNotes: { type: String },
    cancellationReason: { type: String },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    disputeTicket: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportTicket' },
    supportTicketId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportTicket' },
    isDisputeActive: { type: Boolean, default: false },
    ownerAcceptedAt: { type: Date },
    ownerRejectedAt: { type: Date },
    escrowPaidAt: { type: Date },
    paymentAuthorizedAt: { type: Date },
    cancellationWindowExpiresAt: { type: Date },
    windowClosed: { type: Boolean, default: false },
    itemReturnedAt: { type: Date },
    paymentReleasedAt: { type: Date },
    scheduledReturnDate: { type: Date },
  },
  { timestamps: true }
);

// Indexes
rentalSchema.index({ renter: 1 });
rentalSchema.index({ owner: 1 });
rentalSchema.index({ item: 1 });
rentalSchema.index({ status: 1 });
rentalSchema.index({ item: 1, status: 1, startDate: 1, endDate: 1 });

// Generate unique rental code before saving a new document
rentalSchema.pre('save', function (next) {
  if (this.isNew && !this.rentalCode) {
    this.rentalCode = generateRentalCode();
  }
  next();
});

// Virtual: rental duration label
rentalSchema.virtual('rentalDuration').get(function () {
  return `${this.totalDays} day${this.totalDays !== 1 ? 's' : ''}`;
});

module.exports = mongoose.model('Rental', rentalSchema);
module.exports.RENTAL_STATUS = RENTAL_STATUS;
