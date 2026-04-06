'use strict';

const express = require('express');
const router = express.Router();

const {
  createPaymentOrder,
  verifyPayment,
  getPaymentByRentalId,
  confirmPayment,
  refundPayment,
  releaseEscrow,
  getOwnerPayouts,
  handleRazorpayWebhook,
} = require('../controllers/paymentController');

const { authenticateUser } = require('../middleware/authMiddleware');

// Razorpay webhook — no auth, uses Razorpay signature verification
router.post('/webhook', handleRazorpayWebhook);

// All other payment routes require authentication
router.use(authenticateUser);

// Create a Razorpay order for a rental
router.post('/create-order', createPaymentOrder);

// Verify payment after Razorpay checkout (frontend callback)
router.post('/verify-payment', verifyPayment);

// Owner payout history
router.get('/owner/payouts', getOwnerPayouts);

// Payment status for a rental
router.get('/:rentalId', getPaymentByRentalId);

// Owner confirms item handover (captures payment, closes 15-min window)
router.post('/:rentalId/confirm-payment', confirmPayment);

// Either party requests refund within 15-min cancellation window
router.post('/:rentalId/refund', refundPayment);

// Release escrow after item is returned and inspected
router.post('/:rentalId/release-escrow', releaseEscrow);

module.exports = router;
