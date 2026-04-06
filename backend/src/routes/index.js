'use strict';

const express = require('express');
const router = express.Router();

const { sendSuccess } = require('../utils/responseHandler');

// Stub routers for unimplemented endpoints (Phase 1 foundation)
function stubRouter(resourceName) {
  const subRouter = express.Router();
  subRouter.all('*', (req, res) => {
    sendSuccess(res, 200, `${resourceName} endpoint – coming in Phase 2`, null);
  });
  return subRouter;
}

const authRoutes = require('./authRoutes');

router.use('/auth', authRoutes);
router.use('/users', stubRouter('Users'));
router.use('/items', stubRouter('Items'));
router.use('/rentals', stubRouter('Rentals'));
router.use('/payments', stubRouter('Payments'));
router.use('/messages', stubRouter('Messages'));
router.use('/support', stubRouter('Support'));
router.use('/admin', stubRouter('Admin'));
router.use('/notifications', stubRouter('Notifications'));
router.use('/reviews', stubRouter('Reviews'));
router.use('/cart', stubRouter('Cart'));
router.use('/bundles', stubRouter('Bundles'));
router.use('/wishlist', stubRouter('Wishlist'));

module.exports = router;
