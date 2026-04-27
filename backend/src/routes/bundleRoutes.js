'use strict';

const express = require('express');
const router = express.Router();
const {
  createBundle,
  listBundles,
  getBundleById,
  updateBundle,
  deleteBundle,
  getMyBundles,
} = require('../controllers/bundleController');
const { authenticateUser } = require('../middleware/authMiddleware');

// Public routes
router.get('/', listBundles);
router.get('/owner/my-bundles', authenticateUser, getMyBundles);
router.get('/:id', getBundleById);

// Protected routes
router.post('/', authenticateUser, createBundle);
router.put('/:id', authenticateUser, updateBundle);
router.delete('/:id', authenticateUser, deleteBundle);

module.exports = router;
