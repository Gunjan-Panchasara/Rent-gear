'use strict';

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('./errorMiddleware');
const { verifyAccessToken } = require('../utils/tokenUtils');

async function authenticateUser(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required', 401));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId).select('+refreshTokens');

    if (!user) {
      return next(new AppError('User no longer exists', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated', 401));
    }

    if (user.isBanned) {
      return next(new AppError('Your account has been suspended', 403));
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid authentication token', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Authentication token has expired', 401));
    }
    next(error);
  }
}

async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId);
    if (user && user.isActive && !user.isBanned) {
      req.user = user;
    }
  } catch {
    // Token invalid — proceed without user (optional auth)
  }

  next();
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }

    next();
  };
}

function requireEmailVerification(req, res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (!req.user.isEmailVerified) {
    return next(new AppError('Please verify your email address to continue', 403));
  }

  next();
}

function requirePhoneVerification(req, res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (!req.user.isPhoneVerified) {
    return next(new AppError('Please verify your phone number to continue', 403));
  }

  next();
}

module.exports = {
  authenticateUser,
  optionalAuth,
  authorizeRoles,
  requireEmailVerification,
  requirePhoneVerification,
};
