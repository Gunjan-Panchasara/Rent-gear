'use strict';

const logger = require('../config/logger');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

function handleCastError(error) {
  const message = `Invalid value for field '${error.path}': ${error.value}`;
  return new AppError(message, 400);
}

function handleDuplicateKeyError(error) {
  const field = Object.keys(error.keyValue || {})[0] || 'field';
  const value = error.keyValue ? error.keyValue[field] : '';
  const message = `The ${field} '${value}' is already in use. Please use a different value.`;
  return new AppError(message, 400);
}

function handleValidationError(error) {
  const messages = Object.values(error.errors).map((err) => err.message);
  return new AppError(`Validation failed: ${messages.join('. ')}`, 400);
}

function handleJwtError() {
  return new AppError('Invalid authentication token. Please log in again.', 401);
}

function handleJwtExpiredError() {
  return new AppError('Your session has expired. Please log in again.', 401);
}

function sendDevelopmentError(error, res) {
  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    stack: error.stack,
    error,
    timestamp: new Date().toISOString(),
  });
}

function sendProductionError(error, res) {
  if (error.isOperational) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  } else {
    // Unknown / programming error — don't leak details
    logger.error('Unexpected error:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred. Please try again later.',
      timestamp: new Date().toISOString(),
    });
  }
}

function globalErrorHandler(error, req, res, next) {
  error.statusCode = error.statusCode || 500;

  logger.error(`[${error.statusCode}] ${error.message}`, {
    path: req.originalUrl,
    method: req.method,
    stack: error.stack,
  });

  let processedError = error;

  if (error.name === 'CastError') processedError = handleCastError(error);
  else if (error.code === 11000) processedError = handleDuplicateKeyError(error);
  else if (error.name === 'ValidationError') processedError = handleValidationError(error);
  else if (error.name === 'JsonWebTokenError') processedError = handleJwtError();
  else if (error.name === 'TokenExpiredError') processedError = handleJwtExpiredError();

  if (process.env.NODE_ENV === 'development') {
    sendDevelopmentError(processedError, res);
  } else {
    sendProductionError(processedError, res);
  }
}

module.exports = { AppError, globalErrorHandler };
