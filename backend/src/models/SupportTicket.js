'use strict';

const mongoose = require('mongoose');
const { generateTicketCode } = require('../utils/generateCode');

const messageEntrySchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    sentAt: { type: Date, default: Date.now },
    isInternal: { type: Boolean, default: false },
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    filename: { type: String },
  },
  { _id: false }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, unique: true },
    rental: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental' },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    type: {
      type: String,
      enum: ['dispute', 'cancellation', 'damage_claim', 'payment_issue', 'general'],
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'assigned', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    subject: { type: String, required: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 5000 },
    attachments: { type: [attachmentSchema], default: [] },
    messages: { type: [messageEntrySchema], default: [] },
    resolutionNotes: { type: String },
    resolvedAt: { type: Date },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    escrowFrozen: { type: Boolean, default: false },
    escrowFrozenAt: { type: Date },
    escrowUnfrozenAt: { type: Date },
    damageClaimAmount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

supportTicketSchema.pre('save', function (next) {
  if (this.isNew && !this.ticketCode) {
    this.ticketCode = generateTicketCode();
  }
  next();
});

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
