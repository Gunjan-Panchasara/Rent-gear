'use strict';

const express = require('express');
const router = express.Router();

const {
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
} = require('../controllers/rentalController');

const { authenticateUser } = require('../middleware/authMiddleware');

// All rental routes require authentication
router.use(authenticateUser);

// List & create
router.get('/', listRentals);
router.post('/', createRental);

// Owner & renter specific lists (before /:id to avoid route conflicts)
router.get('/owner/my-rentals', getOwnerRentals);
router.get('/renter/my-rentals', getRenterRentals);

// Single rental detail
router.get('/:id', getRentalById);

// Owner actions
router.post('/:id/owner-accept', ownerAcceptRental);
router.post('/:id/owner-reject', ownerRejectRental);

// Cancellation
router.post('/:id/cancel', cancelRental);
router.get('/:id/cancellation-window-status', checkCancellationWindowStatus);

// Pickup phase
router.post('/:id/upload-pickup-photos', uploadPickupPhotos);
router.post('/:id/item-picked-up', markItemPickedUp);

// Return phase
router.post('/:id/upload-return-photos', uploadReturnPhotos);
router.post('/:id/item-returned', markItemReturned);
router.post('/:id/report-damage', reportDamage);

module.exports = router;
