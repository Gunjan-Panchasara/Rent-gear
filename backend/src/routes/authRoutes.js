'use strict';

const express = require('express');
const router = express.Router();

const {
  register,
  login,
  logout,
  refreshAccessToken,
  verifyEmail,
  resendVerificationEmail,
  sendPhoneOtp,
  verifyPhoneOtp,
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
  phoneValidation,
} = require('../middleware/validationMiddleware');

router.post('/register', authLimiter, registerValidation, validateRequest, register);
router.post('/login', authLimiter, loginValidation, validateRequest, login);
router.post('/logout', authenticateUser, logout);
router.post('/refresh-token', refreshAccessToken);
router.get('/verify-email/:token', verifyEmail);
router.post('/send-phone-otp', authenticateUser, otpLimiter, phoneValidation, validateRequest, sendPhoneOtp);
router.post('/verify-phone-otp', authenticateUser, otpLimiter, verifyPhoneOtp);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password/:token', authLimiter, resetPassword);
router.get('/profile', authenticateUser, getProfile);
router.put('/change-password', authenticateUser, changePassword);
router.post('/resend-verification', authenticateUser, authLimiter, resendVerificationEmail);

module.exports = router;
