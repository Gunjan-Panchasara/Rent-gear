'use strict';

const { body, validationResult } = require('express-validator');
const { sendError } = require('../utils/responseHandler');

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }
  next();
}

const registerValidation = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ max: 50 })
    .withMessage('First name must be 50 characters or fewer'),

  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ max: 50 })
    .withMessage('Last name must be 50 characters or fewer'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/(?=.*[a-zA-Z])(?=.*[0-9])/)
    .withMessage('Password must contain at least one letter and one number'),

  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your password')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password').notEmpty().withMessage('Password is required'),
];

const firebasePhoneTokenValidation = [
  body('idToken')
    .trim()
    .notEmpty()
    .withMessage('Firebase ID token is required')
    .isJWT()
    .withMessage('Invalid token format'),
];

const fcmTokenRegisterValidation = [
  body('token')
    .trim()
    .notEmpty()
    .withMessage('FCM token is required')
    .isLength({ min: 80, max: 4096 })
    .withMessage('FCM token length is invalid'),
  body('userAgent').optional().trim().isLength({ max: 512 }).withMessage('userAgent is too long'),
];

const fcmTokenUnregisterValidation = [
  body('token')
    .trim()
    .notEmpty()
    .withMessage('FCM token is required')
    .isLength({ min: 80, max: 4096 })
    .withMessage('FCM token length is invalid'),
];

module.exports = {
  validateRequest,
  registerValidation,
  loginValidation,
  firebasePhoneTokenValidation,
  fcmTokenRegisterValidation,
  fcmTokenUnregisterValidation,
};
