'use strict';

const express = require('express');
const router = express.Router();

const { sendSuccess } = require('../utils/responseHandler');

// Stub routers for unimplemented endpoints (Phase 3+)
function stubRouter(resourceName) {
  const subRouter = express.Router();
  subRouter.all('*', (req, res) => {
    sendSuccess(res, 200, `${resourceName} endpoint – coming in a future phase`, null);
  });
  return subRouter;
}

const authRoutes = require('./authRoutes');
const itemRoutes = require('./itemRoutes');
const categoryRoutes = require('./categoryRoutes');
const rentalRoutes = require('./rentalRoutes');
const paymentRoutes = require('./paymentRoutes');
const messageRoutes = require('./messageRoutes');
const notificationRoutes = require('./notificationRoutes');

router.use('/auth', authRoutes);
router.use('/items', itemRoutes);
router.use('/categories', categoryRoutes);
router.use('/rentals', rentalRoutes);
router.use('/payments', paymentRoutes);
router.use('/messages', messageRoutes);
router.use('/notifications', notificationRoutes);

// Phase 5+ stubs
router.use('/users', stubRouter('Users'));
router.use('/support', stubRouter('Support'));
router.use('/admin', stubRouter('Admin'));
router.use('/reviews', stubRouter('Reviews'));
router.use('/cart', stubRouter('Cart'));
router.use('/bundles', stubRouter('Bundles'));
router.use('/wishlist', stubRouter('Wishlist'));

module.exports = router;
