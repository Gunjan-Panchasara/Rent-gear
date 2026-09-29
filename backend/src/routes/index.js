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
const reviewRoutes = require('./reviewRoutes');
const supportRoutes = require('./supportRoutes');
const cartRoutes = require('./cartRoutes');
const bundleRoutes = require('./bundleRoutes');
const adminRoutes = require('./adminRoutes');
const wishlistRoutes = require('./wishlistRoutes');

router.use('/auth', authRoutes);
router.use('/items', itemRoutes);
router.use('/categories', categoryRoutes);
router.use('/rentals', rentalRoutes);
router.use('/payments', paymentRoutes);
router.use('/messages', messageRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reviews', reviewRoutes);
router.use('/support', supportRoutes);
router.use('/cart', cartRoutes);
router.use('/bundles', bundleRoutes);

router.use('/admin', adminRoutes);

router.use('/wishlist', wishlistRoutes);

// Phase 5+ stubs
router.use('/users', stubRouter('Users'));

module.exports = router;
