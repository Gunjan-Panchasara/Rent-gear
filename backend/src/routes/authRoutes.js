'use strict';

const express = require('express');
const router = express.Router();

const {
  register,
  login,
  logout,
  refreshAccessToken,
  verifyEmail,
  verifyPhoneWithFirebase,
  forgotPassword,
  resetPassword,
  getProfile,
  changePassword,
} = require('../controllers/authController');

const { authenticateUser } = require('../middleware/authMiddleware');
const { authLimiter, otpLimiter } = require('../middleware/rateLimitMiddleware');
const {
  validateRequest,
  registerValidation,
  loginValidation,
  firebasePhoneTokenValidation,
} = require('../middleware/validationMiddleware');

router.post('/register', authLimiter, registerValidation, validateRequest, register);
router.post('/login', authLimiter, loginValidation, validateRequest, login);
router.post('/logout', authenticateUser, logout);
router.post('/refresh-token', refreshAccessToken);
router.get('/verify-email/:token', verifyEmail);
router.post(
  '/verify-phone-firebase',
  authenticateUser,
  otpLimiter,
  firebasePhoneTokenValidation,
  validateRequest,
  verifyPhoneWithFirebase
);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);
router.get('/profile', authenticateUser, getProfile);
router.put('/change-password', authenticateUser, changePassword);

module.exports = router;
