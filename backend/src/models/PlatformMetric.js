'use strict';

const mongoose = require('mongoose');

const platformMetricSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true },
    totalUsers: { type: Number, default: 0 },
    newUsers: { type: Number, default: 0 },
    totalActiveListings: { type: Number, default: 0 },
    totalRentals: { type: Number, default: 0 },
    newRentals: { type: Number, default: 0 },
    completedRentals: { type: Number, default: 0 },
    cancelledRentals: { type: Number, default: 0 },
    disputedRentals: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    totalEscrowHeld: { type: Number, default: 0 },
    totalPaymentFailures: { type: Number, default: 0 },
    openSupportTickets: { type: Number, default: 0 },
    resolvedSupportTickets: { type: Number, default: 0 },
  },
  { timestamps: true }
);

platformMetricSchema.index({ date: 1 });

module.exports = mongoose.model('PlatformMetric', platformMetricSchema);
