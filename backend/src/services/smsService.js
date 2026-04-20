'use strict';

const logger = require('../config/logger');

/**
 * Transactional SMS (reminders, alerts). Logs only — no third-party SMS provider.
 * Phone OTP uses Firebase Phone Auth from the client; this module covers optional notices.
 */
async function sendSms(phoneNumber, message) {
  logger.info(`[SMS] To: ${phoneNumber} | ${message}`);
  return { stub: true, phoneNumber, message };
}

async function sendOtpSms(phoneNumber, otp) {
  const message = `Your RentGear OTP is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. Do not share this code.`;
  return sendSms(phoneNumber, message);
}

async function sendReturnReminderSms(phoneNumber, itemTitle, returnDate, ownerContactLink) {
  const dateStr = new Date(returnDate).toDateString();
  const message = `Reminder: Return "${itemTitle}" by ${dateStr}. Contact owner: ${ownerContactLink || 'Check the app'}`;
  return sendSms(phoneNumber, message);
}

async function sendPaymentSuccessSms(phoneNumber, amount, itemTitle, returnDate) {
  const dateStr = new Date(returnDate).toDateString();
  const message = `₹${amount} received for "${itemTitle}" rental. Return by ${dateStr}.`;
  return sendSms(phoneNumber, message);
}

async function sendDamageReportedSms(phoneNumber) {
  const message = 'A damage claim has been filed for your rental. Check your email for details.';
  return sendSms(phoneNumber, message);
}

async function sendTicketResolvedSms(phoneNumber) {
  const message = 'Your RentGear support ticket has been resolved. Check your email for details.';
  return sendSms(phoneNumber, message);
}

module.exports = {
  sendSms,
  sendOtpSms,
  sendReturnReminderSms,
  sendPaymentSuccessSms,
  sendDamageReportedSms,
  sendTicketResolvedSms,
};
