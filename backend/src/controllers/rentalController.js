'use strict';

const mongoose = require('mongoose');
const Rental = require('../models/Rental');
const Item = require('../models/Item');
const EscrowPayment = require('../models/EscrowPayment');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const { calculateRentalAmount, calculatePriceBreakdown, calculateOwnerPayout } = require('../utils/pricingUtils');
const { createNotification } = require('../services/notificationService');
const { captureAuthorizedPayment, scheduleEscrowAutoRelease } = require('./paymentController');
const logger = require('../config/logger');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

const BOOKING_BLOCKING_STATUSES = [
  'requested',
  'owner_accepted',
  'awaiting_pickup',
  'item_picked_up',
  'rental_active',
];

/**
 * Validate that requested rental dates meet item constraints.
 */
function validateRentalDates(startDate, endDate, item) {
  const now = new Date();
  if (startDate < now) {
    throw new AppError('Start date cannot be in the past', 400);
  }
  if (endDate <= startDate) {
    throw new AppError('End date must be after start date', 400);
  }

  const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

  if (totalDays < item.minimumRentalDays) {
    throw new AppError(
      `Minimum rental duration for this item is ${item.minimumRentalDays} day(s)`,
      400
    );
  }
  if (totalDays > item.maximumRentalDays) {
    throw new AppError(
      `Maximum rental duration for this item is ${item.maximumRentalDays} day(s)`,
      400
    );
  }

  return totalDays;
}

// ─── Create Rental Request ────────────────────────────────────────────────────

async function createRental(req, res, next) {
  try {
    const renterId = req.user._id;
    const {
      itemId,
      startDate: startDateStr,
      endDate: endDateStr,
      hasInsurance = false,
      pickupLocation,
      renterNotes,
    } = req.body;

    if (!itemId || !startDateStr || !endDateStr) {
      return next(new AppError('itemId, startDate, and endDate are required', 400));
    }

    if (!isValidObjectId(itemId)) {
      return next(new AppError('Invalid item ID', 400));
    }

    const item = await Item.findById(itemId).populate('owner');
    if (!item) return next(new AppError('Item not found', 404));
    if (!item.isActive || !item.isAvailable) {
      return next(new AppError('Item is not available for rental', 400));
    }

    // Owner cannot rent their own item
    if (String(item.owner?._id || item.owner) === String(renterId)) {
      return next(new AppError('You cannot rent your own item', 400));
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    let totalDays;
    try {
      totalDays = validateRentalDates(startDate, endDate, item);
    } catch (err) {
      return next(err);
    }

    // Check renter has no active rental
    const activeRental = await Rental.findOne({
      renter: renterId,
      status: { $in: BOOKING_BLOCKING_STATUSES },
    });
    if (activeRental) {
      return next(new AppError('You already have an active rental. Complete or cancel it before requesting a new one.', 400));
    }

    // Date ranges are half-open: a rental ending when another begins does not
    // conflict, while every actual overlap for the same item is rejected.
    const conflictingItemRental = await Rental.findOne({
      item: item._id,
      status: { $in: BOOKING_BLOCKING_STATUSES },
      startDate: { $lt: endDate },
      endDate: { $gt: startDate },
    });
    if (conflictingItemRental) {
      return next(new AppError('This item is already booked for the selected dates', 409));
    }

    const rentalAmount = calculateRentalAmount(
      item.pricePerDay,
      item.pricePerWeek,
      item.pricePerMonth,
      totalDays
    );

    const depositAmount = item.depositAmount || 0;
    const breakdown = calculatePriceBreakdown(rentalAmount, depositAmount, hasInsurance);
    const ownerPayoutAmount = calculateOwnerPayout(rentalAmount);

    const rental = new Rental({
      renter: renterId,
      owner: item.owner,
      item: item._id,
      startDate,
      endDate,
      totalDays,
      rentalAmountPerDay: item.pricePerDay,
      totalRentalAmount: rentalAmount,
      depositAmount: breakdown.depositAmount,
      hasInsurance,
      insuranceAmount: breakdown.insuranceFee,
      platformFeeAmount: breakdown.platformFee,
      gstAmount: breakdown.gst,
      totalAmountCharged: breakdown.totalAmount,
      ownerPayoutAmount,
      pickupLocation: pickupLocation || null,
      renterNotes: renterNotes || '',
      scheduledReturnDate: endDate,
    });

    await rental.save();

    // Notify Owner
    try {
      await createNotification({
        user: item.owner._id,
        title: 'New Rental Request',
        body: `You have received a new rental request for "${item.title}" from ${req.user.firstName}.`,
        type: 'rental_request',
        relatedRental: rental._id,
        relatedItem: item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: item.owner.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send owner notification for rental ${rental._id}:`, err);
    }

    logger.info(`Rental created: ${rental.rentalCode} by renter ${renterId}`);

    return sendSuccess(res, 201, 'Rental request submitted successfully', {
      rental: {
        _id: rental._id,
        rentalCode: rental.rentalCode,
        status: rental.status,
        item: {
          _id: item._id,
          title: item.title,
        },
        priceBreakdown: breakdown,
        totalDays,
        startDate,
        endDate,
        createdAt: rental.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── List Rentals ─────────────────────────────────────────────────────────────

async function listRentals(req, res, next) {
  try {
    const userId = req.user._id;
    const { status, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { $or: [{ renter: userId }, { owner: userId }] };
    if (status && typeof status === 'string') filter.status = status;

    const [rentals, total] = await Promise.all([
      Rental.find(filter)
        .populate('item', 'title images pricePerDay')
        .populate('renter', 'firstName lastName profilePicture')
        .populate('owner', 'firstName lastName profilePicture')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Rental.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Rentals retrieved successfully', {
      rentals,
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

// ─── Get Rental By ID ─────────────────────────────────────────────────────────

async function getRentalById(req, res, next) {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid rental ID', 400));
    }

    const rental = await Rental.findById(id)
      .populate('item', 'title images pricePerDay depositAmount location')
      .populate('renter', 'firstName lastName profilePicture trustScore')
      .populate('owner', 'firstName lastName profilePicture trustScore')
      .populate('escrowPayment')
      .lean();

    if (!rental) return next(new AppError('Rental not found', 404));

    const isParty =
      String(rental.renter._id) === String(userId) ||
      String(rental.owner._id) === String(userId);

    if (!isParty && req.user.role === 'user') {
      return next(new AppError('You do not have access to this rental', 403));
    }

    return sendSuccess(res, 200, 'Rental retrieved successfully', { rental });
  } catch (error) {
    next(error);
  }
}

// ─── Owner's Rentals ──────────────────────────────────────────────────────────

async function getOwnerRentals(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { status, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { owner: ownerId };
    if (status && typeof status === 'string') filter.status = status;

    const [rentals, total] = await Promise.all([
      Rental.find(filter)
        .populate('item', 'title images pricePerDay')
        .populate('renter', 'firstName lastName profilePicture trustScore')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Rental.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Owner rentals retrieved successfully', {
      rentals,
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

// ─── Renter's Rentals ─────────────────────────────────────────────────────────

async function getRenterRentals(req, res, next) {
  try {
    const renterId = req.user._id;
    const { status, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { renter: renterId };
    if (status && typeof status === 'string') filter.status = status;

    const [rentals, total] = await Promise.all([
      Rental.find(filter)
        .populate('item', 'title images pricePerDay')
        .populate('owner', 'firstName lastName profilePicture trustScore')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Rental.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Renter rentals retrieved successfully', {
      rentals,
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

// ─── Owner Accepts Rental ─────────────────────────────────────────────────────

async function ownerAcceptRental(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { meetingDateTime, ownerNotes } = req.body;

    const rental = await Rental.findById(id).populate('renter item');
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.owner?._id || rental.owner) !== String(ownerId)) {
      return next(new AppError('Only the item owner can accept this rental', 403));
    }

    if (rental.status !== 'requested') {
      return next(new AppError(`Cannot accept rental in status: ${rental.status}`, 400));
    }

    rental.status = 'owner_accepted';
    rental.ownerAcceptedAt = new Date();
    if (ownerNotes) rental.ownerNotes = ownerNotes;
    if (meetingDateTime) {
      rental.pickupLocation = rental.pickupLocation || {};
      rental.pickupVerification = { ...rental.pickupVerification };
    }

    await rental.save();

    // Notify Renter
    try {
      await createNotification({
        user: rental.renter._id,
        title: 'Rental Request Accepted',
        body: `Your request for "${rental.item.title}" has been accepted! You can now proceed with the pickup arrangements.`,
        type: 'rental_accepted',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.renter.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send renter notification for rental ${rental._id}:`, err);
    }

    logger.info(`Rental ${rental.rentalCode} accepted by owner ${ownerId}`);

    return sendSuccess(res, 200, 'Rental request accepted', {
      rental: {
        _id: rental._id,
        rentalCode: rental.rentalCode,
        status: rental.status,
        ownerAcceptedAt: rental.ownerAcceptedAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Owner Rejects Rental ─────────────────────────────────────────────────────

async function ownerRejectRental(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { reason } = req.body;

    const rental = await Rental.findById(id).populate('renter item');
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.owner?._id || rental.owner) !== String(ownerId)) {
      return next(new AppError('Only the item owner can reject this rental', 403));
    }

    if (rental.status !== 'requested') {
      return next(new AppError(`Cannot reject rental in status: ${rental.status}`, 400));
    }

    rental.status = 'owner_rejected';
    rental.ownerRejectedAt = new Date();
    rental.cancellationReason = reason || 'Rejected by owner';
    rental.cancelledBy = ownerId;

    await rental.save();

    // Notify Renter
    try {
      await createNotification({
        user: rental.renter._id,
        title: 'Rental Request Rejected',
        body: `Your request for "${rental.item.title}" was declined by the owner. Reason: ${rental.cancellationReason}`,
        type: 'rental_rejected',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.renter.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send renter notification for rental ${rental._id}:`, err);
    }

    logger.info(`Rental ${rental.rentalCode} rejected by owner ${ownerId}`);

    return sendSuccess(res, 200, 'Rental request rejected', {
      rental: {
        _id: rental._id,
        rentalCode: rental.rentalCode,
        status: rental.status,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Cancel Rental ────────────────────────────────────────────────────────────

async function cancelRental(req, res, next) {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const { reason } = req.body;

    const rental = await Rental.findById(id).populate('escrowPayment renter owner item');
    if (!rental) return next(new AppError('Rental not found', 404));

    const isRenter = String(rental.renter?._id || rental.renter) === String(userId);
    const isOwner = String(rental.owner?._id || rental.owner) === String(userId);
    if (!isRenter && !isOwner) {
      return next(new AppError('You are not a party to this rental', 403));
    }

    // Cancellable statuses before any payment
    const cancellableBeforePayment = ['requested', 'owner_accepted', 'awaiting_pickup'];

    if (cancellableBeforePayment.includes(rental.status)) {
      rental.status = 'cancelled';
      rental.cancelledBy = userId;
      rental.cancelledAt = new Date();
      rental.cancellationReason = reason || 'Cancelled by party';
      await rental.save();

      // Notify the other party
      const notifyUser = isRenter ? rental.owner : rental.renter;
      try {
        await createNotification({
          user: notifyUser._id,
          title: 'Rental Cancelled',
          body: `The rental for "${rental.item.title}" has been cancelled by the ${isRenter ? 'renter' : 'owner'}.`,
          type: 'rental_cancelled',
          relatedRental: rental._id,
          relatedItem: rental.item._id,
          channels: { email: true, push: true },
          metadata: {
            userEmail: notifyUser.email,
          },
        });
      } catch (err) {
        logger.error(`Failed to send cancellation notification for rental ${rental._id}:`, err);
      }

      return sendSuccess(res, 200, 'Rental cancelled successfully. No payment was charged.', {
        rental: {
          _id: rental._id,
          rentalCode: rental.rentalCode,
          status: rental.status,
        },
      });
    }

    // After rental is active, cannot cancel via this endpoint
    if (['rental_active', 'item_returned', 'payment_released'].includes(rental.status)) {
      return next(
        new AppError(
          'Rental is active or completed. Please raise a support ticket to request cancellation.',
          400
        )
      );
    }

    return next(new AppError(`Cannot cancel rental in status: ${rental.status}`, 400));
  } catch (error) {
    next(error);
  }
}

// ─── Check Cancellation Window ────────────────────────────────────────────────

async function checkCancellationWindowStatus(req, res, next) {
  try {
    const { id } = req.params;

    const rental = await Rental.findById(id).lean();
    if (!rental) return next(new AppError('Rental not found', 404));

    const now = new Date();
    const isWindowOpen = Boolean(
      rental.cancellationWindowExpiresAt &&
      now < new Date(rental.cancellationWindowExpiresAt) &&
      !rental.windowClosed
    );

    const minutesRemaining = isWindowOpen
      ? Math.max(0, Math.ceil((new Date(rental.cancellationWindowExpiresAt) - now) / 60000))
      : 0;

    return sendSuccess(res, 200, 'Cancellation window status', {
      isWindowOpen,
      minutesRemaining,
      expiresAt: rental.cancellationWindowExpiresAt || null,
      windowClosed: rental.windowClosed,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Mark Item Picked Up ──────────────────────────────────────────────────────

async function markItemPickedUp(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;

    const rental = await Rental.findById(id).populate('escrowPayment renter item');
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.owner?._id || rental.owner) !== String(ownerId)) {
      return next(new AppError('Only the item owner can mark item as picked up', 403));
    }

    if (rental.status !== 'item_picked_up') {
      return next(
        new AppError(
          'Payment must be authorized before marking item as picked up',
          400
        )
      );
    }

    rental.pickupVerification = rental.pickupVerification || {};
    rental.pickupVerification.verifiedByOwner = true;
    rental.pickupVerification.time = new Date();

    await rental.save();

    const { escrowPayment } = await captureAuthorizedPayment(rental);

    // Notify Renter
    try {
      await createNotification({
        user: rental.renter._id,
        title: 'Rental Active',
        body: `The item "${rental.item.title}" has been marked as picked up. Your rental is now active!`,
        type: 'rental_active',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.renter.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send active notification for rental ${rental._id}:`, err);
    }

    logger.info(`Rental ${rental.rentalCode} marked as active, item handed over`);

    return sendSuccess(res, 200, 'Item handed over. Rental period has started.', {
      rental: {
        _id: rental._id,
        rentalCode: rental.rentalCode,
        status: rental.status,
        actualPickupDate: rental.actualPickupDate,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Upload Pickup Photos ─────────────────────────────────────────────────────

async function uploadPickupPhotos(req, res, next) {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const { photos } = req.body;

    if (!photos || !Array.isArray(photos) || photos.length === 0) {
      return next(new AppError('At least one photo URL is required', 400));
    }

    const rental = await Rental.findById(id);
    if (!rental) return next(new AppError('Rental not found', 404));

    const isParty =
      String(rental.renter) === String(userId) ||
      String(rental.owner) === String(userId);
    if (!isParty) return next(new AppError('You are not a party to this rental', 403));

    if (!['owner_accepted', 'awaiting_pickup', 'item_picked_up'].includes(rental.status)) {
      return next(new AppError('Photos can only be uploaded before or during pickup', 400));
    }

    rental.pickupVerification = rental.pickupVerification || {};
    rental.pickupVerification.photos = [
      ...(rental.pickupVerification.photos || []),
      ...photos,
    ];

    if (String(rental.renter) === String(userId)) {
      rental.pickupVerification.verifiedByRenter = true;
    } else {
      rental.pickupVerification.verifiedByOwner = true;
    }

    await rental.save();

    return sendSuccess(res, 200, 'Pickup photos uploaded successfully', {
      photos: rental.pickupVerification.photos,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Mark Item Returned ───────────────────────────────────────────────────────

async function markItemReturned(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { conditionReported } = req.body;

    const rental = await Rental.findById(id).populate('renter item escrowPayment');
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.owner?._id || rental.owner) !== String(ownerId)) {
      return next(new AppError('Only the item owner can mark item as returned', 403));
    }

    if (rental.status !== 'rental_active') {
      return next(new AppError(`Cannot mark returned from status: ${rental.status}`, 400));
    }

    rental.status = 'item_returned';
    rental.actualReturnDate = new Date();
    rental.itemReturnedAt = new Date();

    rental.returnVerification = rental.returnVerification || {};
    rental.returnVerification.time = new Date();
    rental.returnVerification.conditionReported = conditionReported || 'same';
    rental.returnVerification.verifiedByOwner = true;

    await rental.save();

    try {
      await scheduleEscrowAutoRelease(rental.escrowPayment, rental.actualReturnDate);
    } catch (error) {
      logger.error(`Failed to schedule escrow auto-release for rental ${rental._id}:`, error);
    }

    // Notify Renter
    try {
      await createNotification({
        user: rental.renter._id,
        title: 'Item Returned',
        body: `The owner has confirmed the return of "${rental.item.title}". Thank you for using Rent-gear!`,
        type: 'item_returned',
        relatedRental: rental._id,
        relatedItem: rental.item._id,
        channels: { email: true, push: true },
        metadata: {
          userEmail: rental.renter.email,
        },
      });
    } catch (err) {
      logger.error(`Failed to send return notification for rental ${rental._id}:`, err);
    }

    logger.info(`Rental ${rental.rentalCode} item returned`);

    return sendSuccess(res, 200, 'Item marked as returned', {
      rental: {
        _id: rental._id,
        rentalCode: rental.rentalCode,
        status: rental.status,
        actualReturnDate: rental.actualReturnDate,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Upload Return Photos ─────────────────────────────────────────────────────

async function uploadReturnPhotos(req, res, next) {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const { photos } = req.body;

    if (!photos || !Array.isArray(photos) || photos.length === 0) {
      return next(new AppError('At least one photo URL is required', 400));
    }

    const rental = await Rental.findById(id);
    if (!rental) return next(new AppError('Rental not found', 404));

    const isParty =
      String(rental.renter) === String(userId) ||
      String(rental.owner) === String(userId);
    if (!isParty) return next(new AppError('You are not a party to this rental', 403));

    if (!['rental_active', 'item_returned'].includes(rental.status)) {
      return next(new AppError('Return photos can only be uploaded during or after return', 400));
    }

    rental.returnVerification = rental.returnVerification || {};
    rental.returnVerification.photos = [
      ...(rental.returnVerification.photos || []),
      ...photos,
    ];

    if (String(rental.renter) === String(userId)) {
      rental.returnVerification.verifiedByRenter = true;
    } else {
      rental.returnVerification.verifiedByOwner = true;
    }

    await rental.save();

    return sendSuccess(res, 200, 'Return photos uploaded successfully', {
      photos: rental.returnVerification.photos,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Report Damage ────────────────────────────────────────────────────────────

async function reportDamage(req, res, next) {
  try {
    const ownerId = req.user._id;
    const { id } = req.params;
    const { description, estimatedAmount, photos } = req.body;

    const rental = await Rental.findById(id);
    if (!rental) return next(new AppError('Rental not found', 404));

    if (String(rental.owner?._id || rental.owner) !== String(ownerId)) {
      return next(new AppError('Only the item owner can report damage', 403));
    }

    if (rental.status !== 'item_returned') {
      return next(new AppError('Damage can only be reported after item is returned', 400));
    }

    if (!description) {
      return next(new AppError('Damage description is required', 400));
    }

    rental.damageDetails = {
      isReported: true,
      reportedAt: new Date(),
      reportedBy: ownerId,
      description,
      estimatedAmount: estimatedAmount || 0,
      photos: photos || [],
    };

    rental.isDisputeActive = true;
    rental.status = 'disputed';

    await rental.save();

    logger.info(`Damage reported on rental ${rental.rentalCode} by owner ${ownerId}`);

    return sendSuccess(res, 200, 'Damage reported successfully. Escrow funds are frozen pending investigation.', {
      rental: {
        _id: rental._id,
        rentalCode: rental.rentalCode,
        status: rental.status,
        damageDetails: rental.damageDetails,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createRental,
  listRentals,
  getRentalById,
  getOwnerRentals,
  getRenterRentals,
  ownerAcceptRental,
  ownerRejectRental,
  cancelRental,
  checkCancellationWindowStatus,
  markItemPickedUp,
  uploadPickupPhotos,
  markItemReturned,
  uploadReturnPhotos,
  reportDamage,
};
