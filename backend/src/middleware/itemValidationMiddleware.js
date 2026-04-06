'use strict';

const { body, query, param } = require('express-validator');
const { ITEM_CATEGORIES } = require('../models/Item');

const createItemValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 100 })
    .withMessage('Title must be 100 characters or fewer'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 2000 })
    .withMessage('Description must be 2000 characters or fewer'),

  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(ITEM_CATEGORIES)
    .withMessage(`Category must be one of: ${ITEM_CATEGORIES.join(', ')}`),

  body('condition')
    .notEmpty()
    .withMessage('Condition is required')
    .isIn(['new', 'like_new', 'good', 'fair', 'poor'])
    .withMessage('Condition must be one of: new, like_new, good, fair, poor'),

  body('pricePerDay')
    .notEmpty()
    .withMessage('Price per day is required')
    .isFloat({ min: 0 })
    .withMessage('Price per day must be a non-negative number'),

  body('pricePerWeek')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per week must be a non-negative number'),

  body('pricePerMonth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per month must be a non-negative number'),

  body('depositAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Deposit amount must be a non-negative number'),

  body('minimumRentalDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Minimum rental days must be at least 1'),

  body('maximumRentalDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Maximum rental days must be at least 1'),

  body('insuranceAvailable')
    .optional()
    .isBoolean()
    .withMessage('Insurance available must be a boolean'),

  body('insurancePricePerDay')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Insurance price per day must be a non-negative number'),
];

const updateItemValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Title must be 100 characters or fewer'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must be 2000 characters or fewer'),

  body('category')
    .optional()
    .isIn(ITEM_CATEGORIES)
    .withMessage(`Category must be one of: ${ITEM_CATEGORIES.join(', ')}`),

  body('condition')
    .optional()
    .isIn(['new', 'like_new', 'good', 'fair', 'poor'])
    .withMessage('Condition must be one of: new, like_new, good, fair, poor'),

  body('pricePerDay')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per day must be a non-negative number'),

  body('pricePerWeek')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per week must be a non-negative number'),

  body('pricePerMonth')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per month must be a non-negative number'),

  body('depositAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Deposit amount must be a non-negative number'),

  body('minimumRentalDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Minimum rental days must be at least 1'),

  body('maximumRentalDays')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Maximum rental days must be at least 1'),

  body('isAvailable')
    .optional()
    .isBoolean()
    .withMessage('isAvailable must be a boolean'),

  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

const listItemsQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('Min price must be non-negative'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('Max price must be non-negative'),
  query('category').optional().isIn(ITEM_CATEGORIES).withMessage('Invalid category'),
  query('condition')
    .optional()
    .isIn(['new', 'like_new', 'good', 'fair', 'poor'])
    .withMessage('Invalid condition'),
  query('sortBy')
    .optional()
    .isIn(['newest', 'priceAsc', 'priceDesc', 'rating', 'popular'])
    .withMessage('Invalid sort option'),
];

module.exports = { createItemValidation, updateItemValidation, listItemsQueryValidation };
