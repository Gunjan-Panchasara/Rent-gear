'use strict';

const mongoose = require('mongoose');

const evidenceImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String },
  },
  { _id: false }
);

const insuranceClaimSchema = new mongoose.Schema(
  {
    rental: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental', required: true },
    escrowPayment: { type: mongoose.Schema.Types.ObjectId, ref: 'EscrowPayment', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    claimType: { type: String, enum: ['damage', 'loss', 'theft'], required: true },
    description: { type: String, required: true, maxlength: 3000 },
    evidenceImages: { type: [evidenceImageSchema], default: [] },
    claimAmount: { type: Number, required: true, min: 0 },
    approvedAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'approved', 'rejected', 'settled'],
      default: 'submitted',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewNotes: { type: String },
    settlementDate: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InsuranceClaim', insuranceClaimSchema);
