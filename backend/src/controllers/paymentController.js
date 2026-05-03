'use strict';

const crypto = require('crypto');
const mongoose = require('mongoose');
const Rental = require('../models/Rental');
const EscrowPayment = require('../models/EscrowPayment');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const { calculatePriceBreakdown, calculateOwnerPayout } = require('../utils/pricingUtils');
const { PAYMENT_WINDOW_MINUTES } = require('../utils/constants');
const { createNotification } = require('../services/notificationService');
const logger = require('../config/logger');

// ─── Razorpay Instance (lazy-loaded so tests can mock it) ─────────────────────

function getRazorpayInstance() {
  const Razorpay = require('razorpay');
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || '',
    key_secret: process.env.RAZORPAY_KEY_SECRET || '',
  });
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// ─── Create Payment Order ─────────────────────────────────────────────────────

async function createPaymentOrder(req, res, next) {
  try {
    const renterId = req.user._id;
    const { rentalId } = req.body;

    if (!rentalId) return next(new AppError('rentalId is required', 400));
    if (!isValidObjectId(rentalId)) return next(new AppError('Invalid rental ID', 400));

    const rental = await Rental.findById(rentalId).populate('item');
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.renter) !== String(renterId)) {
      return next(new AppError('Only the renter can initiate payment', 403));
    }

    if (!['owner_accepted', 'awaiting_pickup'].includes(rental.status)) {
      return next(
        new AppError(
          'Payment can only be initiated after owner accepts and both parties have met for pickup',
          400
        )
      );
    }

    // Recalculate breakdown to ensure accuracy
    const breakdown = calculatePriceBreakdown(
      rental.totalRentalAmount,
      rental.depositAmount,
      rental.hasInsurance
    );

    // Amount in paise (Razorpay expects smallest currency unit)
    const amountInPaise = Math.round(breakdown.totalAmount * 100);

    let razorpayOrder;
    try {
      const razorpay = getRazorpayInstance();
      razorpayOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: rental.rentalCode,
        notes: {
          rentalId: String(rental._id),
          renterId: String(renterId),
          ownerId: String(rental.owner),
        },
      });
    } catch (err) {
      logger.error(`Razorpay order creation failed: ${err.message}`);
      return next(new AppError('Payment gateway error. Please try again.', 502));
    }

    // Create escrow record
    const ownerPayout = calculateOwnerPayout(rental.totalRentalAmount);

    const escrowPayment = new EscrowPayment({
      rental: rental._id,
      renter: renterId,
      owner: rental.owner,
      razorpayOrderId: razorpayOrder.id,
      status: 'pending',
      totalAmountPaid: breakdown.totalAmount,
      rentalAmount: breakdown.rentalAmount,
      depositAmount: breakdown.depositAmount,
      platformFeeAmount: breakdown.platformFee,
      insuranceFeeAmount: breakdown.insuranceFee,
      gstAmount: breakdown.gst,
      ownerPayoutAmount: ownerPayout,
    });

    await escrowPayment.save();

    rental.escrowPayment = escrowPayment._id;
    await rental.save();

    return sendSuccess(res, 201, 'Payment order created successfully', {
      orderId: razorpayOrder.id,
      amount: amountInPaise,
      currency: 'INR',
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      priceBreakdown: breakdown,
      escrowPaymentId: escrowPayment._id,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Verify Payment (Razorpay Webhook / Frontend Callback) ───────────────────

async function verifyPayment(req, res, next) {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, rentalId } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return next(new AppError('razorpayOrderId, razorpayPaymentId, and razorpaySignature are required', 400));
    }

    // Verify Razorpay signature
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      return next(new AppError('Payment verification failed: invalid signature', 400));
    }

    const escrowPayment = await EscrowPayment.findOne({ razorpayOrderId });
    if (!escrowPayment) return next(new AppError('Escrow payment record not found', 404));

    const rental = await Rental.findById(escrowPayment.rental).populate('renter owner item');
    if (!rental) return next(new AppError('Rental not found', 404));

    const now = new Date();
    const windowExpiresAt = new Date(now.getTime() + PAYMENT_WINDOW_MINUTES * 60 * 1000);

    // Update escrow to authorized with 15-min cancellation window
    escrowPayment.razorpayPaymentId = razorpayPaymentId;
    escrowPayment.razorpaySignature = razorpaySignature;
    escrowPayment.status = 'authorized';
    escrowPayment.authorizedAt = now;
    escrowPayment.cancellationWindowOpen = true;
    escrowPayment.cancellationWindowExpiresAt = windowExpiresAt;
    escrowPayment.paymentWindowExpiresAt = windowExpiresAt;
    await escrowPayment.save();

    // Update rental status
    rental.status = 'item_picked_up';
    rental.escrowPaidAt = now;
    rental.paymentAuthorizedAt = now;
    rental.cancellationWindowExpiresAt = windowExpiresAt;
    rental.windowClosed = false;
    rental.pickupVerification = rental.pickupVerification || {};
    rental.pickupVerification.paymentInitiatedAt = now;
    await rental.save();

    // Notify Owner that payment was authorized and item is picked up
    try {
      await createNotification({
        user: rental.owner._id,
        title: 'Payment Authorized',
        body: `Payment for "${rental.item.title}" has been authorized. The 15-minute cancellation window is now open.`,
        type: 'payment_received',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.owner.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send payment notification to owner:`, err);
    }

    logger.info(
      `Payment authorized for rental ${rental.rentalCode}. 15-min cancellation window opened.`
    );

    return sendSuccess(res, 200, 'Payment authorized. 15-minute cancellation window is now open.', {
      rentalId: rental._id,
      rentalCode: rental.rentalCode,
      status: rental.status,
      cancellationWindowExpiresAt: windowExpiresAt,
      paymentWindowMinutes: PAYMENT_WINDOW_MINUTES,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Get Payment Status ───────────────────────────────────────────────────────

async function getPaymentByRentalId(req, res, next) {
  try {
    const userId = req.user._id;
    const { rentalId } = req.params;

    if (!isValidObjectId(rentalId)) return next(new AppError('Invalid rental ID', 400));

    const rental = await Rental.findById(rentalId);
    if (!rental) return next(new AppError('Rental not found', 404));

    const isParty =
      String(rental.renter) === String(userId) ||
      String(rental.owner) === String(userId);

    if (!isParty && req.user.role === 'user') {
      return next(new AppError('You do not have access to this payment', 403));
    }

    const escrowPayment = await EscrowPayment.findOne({ rental: rentalId }).lean();
    if (!escrowPayment) {
      return sendSuccess(res, 200, 'No payment record found for this rental', { payment: null });
    }

    const now = new Date();
    const isWindowOpen =
      escrowPayment.cancellationWindowOpen &&
      escrowPayment.cancellationWindowExpiresAt &&
      now < new Date(escrowPayment.cancellationWindowExpiresAt);

    return sendSuccess(res, 200, 'Payment details retrieved', {
      payment: {
        ...escrowPayment,
        isCancellationWindowOpen: isWindowOpen,
        minutesRemaining: isWindowOpen
          ? Math.max(0, Math.ceil(
              (new Date(escrowPayment.cancellationWindowExpiresAt) - now) / 60000
            ))
          : 0,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Confirm Payment (Owner Confirms → Capture + Close Window) ────────────────

async function confirmPayment(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { rentalId } = req.params;

    if (!isValidObjectId(rentalId)) return next(new AppError('Invalid rental ID', 400));

    const rental = await Rental.findById(rentalId).populate('escrowPayment renter owner item');
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.owner._id) !== String(ownerId)) {
      return next(new AppError('Only the item owner can confirm payment', 403));
    }

    if (rental.status !== 'item_picked_up') {
      return next(new AppError('Payment can only be confirmed after authorization', 400));
    }

    const escrowPayment = rental.escrowPayment;
    if (!escrowPayment) return next(new AppError('No escrow payment found', 404));

    if (!['authorized', 'held'].includes(escrowPayment.status)) {
      return next(new AppError('Payment is not in an authorizable state', 400));
    }

    // Attempt to capture via Razorpay
    try {
      if (escrowPayment.razorpayPaymentId && process.env.RAZORPAY_KEY_ID) {
        const razorpay = getRazorpayInstance();
        await razorpay.payments.capture(
          escrowPayment.razorpayPaymentId,
          Math.round(escrowPayment.totalAmountPaid * 100),
          'INR'
        );
      }
    } catch (err) {
      logger.warn(`Razorpay capture attempt failed (may already be captured): ${err.message}`);
    }

    escrowPayment.status = 'captured';
    escrowPayment.capturedAt = new Date();
    escrowPayment.cancellationWindowOpen = false;
    await escrowPayment.save();

    rental.windowClosed = true;
    rental.status = 'rental_active';
    rental.actualPickupDate = new Date();
    await rental.save();

    // Notify Renter that payment was captured
    try {
      await createNotification({
        user: rental.renter._id,
        title: 'Payment Confirmed',
        body: `The payment for "${rental.item.title}" has been confirmed and captured. Your rental is officially active!`,
        type: 'payment_received',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.renter.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send capture notification to renter:`, err);
    }

    logger.info(`Payment captured for rental ${rental.rentalCode}. Rental is now active.`);

    return sendSuccess(res, 200, 'Payment confirmed. Rental is now active.', {
      rentalId: rental._id,
      rentalCode: rental.rentalCode,
      status: rental.status,
      capturedAt: escrowPayment.capturedAt,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Refund During 15-Min Window ──────────────────────────────────────────────

async function refundPayment(req, res, next) {
  try {
    const userId = req.user._id;
    const { rentalId } = req.params;
    const { reason } = req.body;

    if (!isValidObjectId(rentalId)) return next(new AppError('Invalid rental ID', 400));

    const rental = await Rental.findById(rentalId).populate('escrowPayment renter owner item');
    if (!rental) return next(new AppError('Rental not found', 404));

    const isRenter = String(rental.renter._id) === String(userId);
    const isOwner = String(rental.owner._id) === String(userId);
    if (!isRenter && !isOwner) {
      return next(new AppError('You are not a party to this rental', 403));
    }

    if (rental.status !== 'item_picked_up') {
      return next(new AppError('Refund is only available immediately after payment authorization', 400));
    }

    if (rental.windowClosed) {
      return next(new AppError('The 15-minute cancellation window has already closed', 400));
    }

    const now = new Date();
    if (
      !rental.cancellationWindowExpiresAt ||
      now > new Date(rental.cancellationWindowExpiresAt)
    ) {
      return next(new AppError('The 15-minute cancellation window has expired', 400));
    }

    const escrowPayment = rental.escrowPayment;
    if (!escrowPayment) return next(new AppError('No escrow payment record found', 404));

    // Process refund via Razorpay
    let razorpayRefundId = null;
    if (escrowPayment.razorpayPaymentId && process.env.RAZORPAY_KEY_ID) {
      try {
        const razorpay = getRazorpayInstance();
        const refundResult = await razorpay.payments.refund(
          escrowPayment.razorpayPaymentId,
          {
            amount: Math.round(escrowPayment.totalAmountPaid * 100),
            notes: {
              reason: reason || 'Cancelled within 15-minute window',
              rentalCode: rental.rentalCode,
            },
          }
        );
        razorpayRefundId = refundResult.id;
      } catch (err) {
        logger.error(`Razorpay refund failed for rental ${rental.rentalCode}: ${err.message}`);
        return next(new AppError('Refund processing failed. Please contact support.', 502));
      }
    }

    // Update escrow payment
    escrowPayment.status = 'refunded';
    escrowPayment.refundStatus = 'processed';
    escrowPayment.refundInitiatedAt = now;
    escrowPayment.refundTransactionId = razorpayRefundId;
    escrowPayment.refundAmount = escrowPayment.totalAmountPaid;
    escrowPayment.refundReason = reason || 'Cancelled within 15-minute window';
    escrowPayment.cancellationWindowOpen = false;
    escrowPayment.refundedAt = now;
    await escrowPayment.save();

    // Update rental
    rental.status = 'cancelled_after_payment';
    rental.windowClosed = true;
    rental.cancelledBy = userId;
    rental.cancelledAt = now;
    rental.cancellationReason = reason || 'Cancelled within 15-minute window';
    rental.refundDetails = {
      amount: escrowPayment.totalAmountPaid,
      status: 'processed',
      razorpayRefundId: razorpayRefundId,
      initiatedAt: now,
      reason: reason || 'Cancelled within 15-minute window',
    };
    await rental.save();

    // Notify the other party
    const notifyUser = isRenter ? rental.owner : rental.renter;
    try {
      await createNotification({
        user: notifyUser._id,
        title: 'Rental Refunded',
        body: `The rental for "${rental.item.title}" has been cancelled and a refund has been initiated by the ${isRenter ? 'renter' : 'owner'}.`,
        type: 'rental_cancelled',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: notifyUser.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send refund notification for rental ${rental._id}:`, err);
    }

    logger.info(
      `Full refund processed for rental ${rental.rentalCode} within 15-min window by ${userId}`
    );

    return sendSuccess(res, 200, `Rental cancelled. Full refund of ₹${escrowPayment.totalAmountPaid} has been initiated.`, {
      rentalId: rental._id,
      rentalCode: rental.rentalCode,
      status: rental.status,
      refundAmount: escrowPayment.totalAmountPaid,
      refundTransactionId: razorpayRefundId,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Release Escrow (After 48-hr inspection or manual trigger) ────────────────

async function releaseEscrow(req, res, next) {
  try {
    const { rentalId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(rentalId)) return next(new AppError('Invalid rental ID', 400));

    const rental = await Rental.findById(rentalId).populate('escrowPayment owner item');
    if (!rental) return next(new AppError('Rental not found', 404));

    const isOwner = String(rental.owner._id) === String(userId);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return next(new AppError('Only the owner or admin can release escrow', 403));
    }

    if (rental.status !== 'item_returned') {
      return next(new AppError('Escrow can only be released after item is returned', 400));
    }

    if (rental.isDisputeActive) {
      return next(new AppError('Escrow cannot be released while a dispute is active', 400));
    }

    const escrowPayment = rental.escrowPayment;
    if (!escrowPayment) return next(new AppError('No escrow payment found', 404));

    // Calculate payout breakdown
    const damageDeducted = rental.damageDetails?.estimatedAmount || 0;
    const ownerReceives = escrowPayment.rentalAmount + Math.min(damageDeducted, escrowPayment.depositAmount);
    const renterReceives = Math.max(0, escrowPayment.depositAmount - damageDeducted);
    const platformReceives = escrowPayment.platformFeeAmount + escrowPayment.gstAmount;
    const insurancePoolReceives = escrowPayment.insuranceFeeAmount;

    escrowPayment.status = 'released';
    escrowPayment.releasedAt = new Date();
    escrowPayment.payoutBreakdown = {
      ownerReceives,
      renterReceives,
      platformReceives,
      insurancePoolReceives,
      damageDeducted,
      damageCoveredByInsurance: rental.hasInsurance && damageDeducted > 0,
    };
    await escrowPayment.save();

    rental.status = 'payment_released';
    rental.paymentReleasedAt = new Date();
    await rental.save();

    // Notify Owner that escrow was released
    try {
      await createNotification({
        user: rental.owner._id,
        title: 'Funds Released',
        body: `The funds for the rental of "${rental.item.title}" have been released to your account.`,
        type: 'payment_released',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.owner.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send release notification to owner:`, err);
    }

    logger.info(`Escrow released for rental ${rental.rentalCode}`);

    return sendSuccess(res, 200, 'Escrow released. Funds distributed to all parties.', {
      rentalId: rental._id,
      rentalCode: rental.rentalCode,
      status: rental.status,
      payoutBreakdown: escrowPayment.payoutBreakdown,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Owner Payouts ────────────────────────────────────────────────────────────

async function getOwnerPayouts(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { owner: ownerId, status: { $in: ['released', 'captured'] } };

    const [payments, total] = await Promise.all([
      EscrowPayment.find(filter)
        .populate('rental', 'rentalCode startDate endDate status')
        .sort({ releasedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      EscrowPayment.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Owner payouts retrieved', {
      payments,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Razorpay Webhook Handler ─────────────────────────────────────────────────

async function handleRazorpayWebhook(req, res, next) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const signature = req.headers['x-razorpay-signature'];

    if (webhookSecret && signature) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      if (expectedSignature !== signature) {
        return next(new AppError('Invalid webhook signature', 400));
      }
    }

    const event = req.body.event;
    const paymentEntity = req.body.payload?.payment?.entity;

    if (!paymentEntity) {
      return sendSuccess(res, 200, 'Webhook received (no payment entity)', null);
    }

    const orderId = paymentEntity.order_id;
    const paymentId = paymentEntity.id;

    const escrowPayment = await EscrowPayment.findOne({ razorpayOrderId: orderId });
    if (!escrowPayment) {
      logger.warn(`Webhook received for unknown order: ${orderId}`);
      return sendSuccess(res, 200, 'Webhook received', null);
    }

    if (event === 'payment.captured') {
      escrowPayment.razorpayPaymentId = paymentId;
      escrowPayment.status = 'captured';
      escrowPayment.capturedAt = new Date();
      escrowPayment.cancellationWindowOpen = false;
      await escrowPayment.save();

      await Rental.findByIdAndUpdate(escrowPayment.rental, {
        windowClosed: true,
        status: 'rental_active',
        actualPickupDate: new Date(),
      });

      logger.info(`Webhook: payment captured for order ${orderId}`);
    } else if (event === 'payment.failed') {
      escrowPayment.status = 'pending';
      await escrowPayment.save();
      logger.warn(`Webhook: payment failed for order ${orderId}`);
    } else if (event === 'refund.processed') {
      escrowPayment.refundStatus = 'processed';
      escrowPayment.refundTransactionId = paymentEntity.id;
      escrowPayment.refundedAt = new Date();
      await escrowPayment.save();
      logger.info(`Webhook: refund processed for order ${orderId}`);
    }

    return sendSuccess(res, 200, 'Webhook processed', null);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getPaymentByRentalId,
  confirmPayment,
  refundPayment,
  releaseEscrow,
  getOwnerPayouts,
  handleRazorpayWebhook,
};
