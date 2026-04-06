'use strict';

const express = require('express');
const router = express.Router();

const {
  createItem,
  listItems,
  getItemById,
  updateItem,
  deleteItem,
  getOwnerItems,
  searchItems,
  getItemsByCategory,
  uploadItemImages,
  removeItemImage,
  estimatePrice,
  checkAvailability,
  markUnavailable,
  getOwnerDashboardStats,
} = require('../controllers/itemController');

const { authenticateUser, optionalAuth } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const {
  createItemValidation,
  updateItemValidation,
  listItemsQueryValidation,
} = require('../middleware/itemValidationMiddleware');
const { uploadItemImages: uploadMiddleware } = require('../middleware/imageUploadMiddleware');

// Public routes (no auth required, optional auth for personalisation)
router.get('/', listItemsQueryValidation, validateRequest, optionalAuth, listItems);
router.get('/search', optionalAuth, searchItems);
router.get('/estimate-price', optionalAuth, estimatePrice);
router.get('/category/:category', optionalAuth, getItemsByCategory);

// Owner dashboard stats (authenticated) — must be before /:id to avoid conflict
router.get('/owner/dashboard-stats', authenticateUser, getOwnerDashboardStats);

// Owner items (authenticated; shows inactive items to the owner themselves)
router.get('/owner/:ownerId', authenticateUser, getOwnerItems);

// Specific item routes (after named static routes)
router.get('/:id/availability', optionalAuth, checkAvailability);
router.get('/:id', optionalAuth, getItemById);

// Protected routes — must be authenticated
router.post('/', authenticateUser, createItemValidation, validateRequest, createItem);
router.put('/:id', authenticateUser, updateItemValidation, validateRequest, updateItem);
router.delete('/:id', authenticateUser, deleteItem);

// Image management
router.post('/:id/images', authenticateUser, uploadMiddleware, uploadItemImages);
router.delete('/:id/images/:imageId', authenticateUser, removeItemImage);

// Availability management
router.post('/:id/mark-unavailable', authenticateUser, markUnavailable);

module.exports = router;
