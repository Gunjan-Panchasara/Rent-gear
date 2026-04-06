'use strict';

const { RENTAL_STATUS, VERIFICATION_LEVELS, USER_ROLES, ITEM_CATEGORIES, TICKET_TYPES, TICKET_STATUS } = require('./constants');

function sendSuccess(res, statusCode, message, data = null, meta = null) {
  const responseBody = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };

  if (meta) {
    responseBody.meta = meta;
  }

  return res.status(statusCode).json(responseBody);
}

function sendError(res, statusCode, message, errors = null) {
  const responseBody = {
    success: false,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errors) {
    responseBody.errors = errors;
  }

  return res.status(statusCode).json(responseBody);
}

module.exports = { sendSuccess, sendError };
