'use strict';

const { v4: uuidv4 } = require('uuid');

function generateRentalCode() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = uuidv4().replace(/-/g, '').substring(0, 6).toUpperCase();
  return `RG-${timestamp}-${random}`;
}

function generateTicketCode() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = uuidv4().replace(/-/g, '').substring(0, 6).toUpperCase();
  return `TKT-${timestamp}-${random}`;
}

module.exports = { generateRentalCode, generateTicketCode };
