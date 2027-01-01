'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');

const { generalLimiter } = require('./middleware/rateLimitMiddleware');
const { globalErrorHandler } = require('./middleware/errorMiddleware');
const { AppError } = require('./middleware/errorMiddleware');
const routes = require('./routes/index');
const logger = require('./config/logger');

const app = express();

// Security headers
app.use(helmet());

// Gzip compress all responses > 1kb — reduces response size by 60-80%
app.use(compression({ threshold: 1024 }));

// CORS – credentials:true allows cookies to be sent by the browser
const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
const allowedOrigins = allowedOrigin
  .split(',')
  .map((origin) => {
    try {
      return new URL(origin.trim()).origin;
    } catch {
      return null;
    }
  })
  .filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// HTTP request logging (skip in test env to keep output clean)
if (process.env.NODE_ENV !== 'test') {
  app.use(
    morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) },
    })
  );
}

// Retain the exact webhook bytes for Razorpay HMAC verification. JSON parsing
// still occurs normally, so controllers receive the same req.body shape.
function captureWebhookRawBody(req, res, buffer) {
  if (req.path === '/api/v1/payments/webhook') {
    req.rawBody = Buffer.from(buffer);
  }
}

// Body parsers
app.use(express.json({ limit: '10mb', verify: captureWebhookRawBody }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

/**
 * CSRF defence for all state-changing API endpoints.
 *
 * Refresh tokens are delivered via HttpOnly + SameSite=Strict cookies, which
 * modern browsers will NOT attach to cross-site requests. This Origin check
 * provides defence-in-depth for older browsers and non-browser clients.
 *
 * Note: CodeQL may flag `res.cookie()` calls that set JWT tokens as
 * "clear-text storage of sensitive data". That is a false positive — storing
 * the opaque refresh token in an HttpOnly cookie is the RECOMMENDED secure
 * delivery mechanism and prevents XSS access to the raw token.
 */
function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (process.env.NODE_ENV === 'test') return next();
  // Razorpay cannot supply a browser Origin header. Its HMAC is validated by
  // the webhook controller against the retained raw request body.
  if (req.path === '/api/v1/payments/webhook') return next();

  const originHeader = req.headers.origin || req.headers.referer;
  let requestOrigin = null;
  try {
    requestOrigin = originHeader ? new URL(originHeader).origin : null;
  } catch {
    requestOrigin = null;
  }
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    return next(new AppError('CSRF validation failed: invalid request origin', 403));
  }
  next();
}

// Global rate limit
app.use('/api', generalLimiter);

// Health check (before CSRF so it works without Origin header in monitoring tools)
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'RentGear API is running',
    data: {
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    },
    timestamp: new Date().toISOString(),
  });
});

// Apply CSRF protection to all state-changing API routes
app.use('/api/v1', csrfProtection);

// Mount all API routes
app.use('/api/v1', routes);

// 404 handler for unknown routes
app.all('*', (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
});

// Global error handler (must be last middleware)
app.use(globalErrorHandler);

module.exports = app;
