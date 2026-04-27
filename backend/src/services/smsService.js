'use strict';

const logger = require('../config/logger');

/**
 * Create a Twilio client lazily so the app starts without Twilio credentials
 * (test / development environments where SMS is not configured).
 */
function createTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    return null;
  }

  try {
    const twilio = require('twilio');
    return twilio(accountSid, authToken);
  } catch {
    logger.warn('Twilio package not available or credentials invalid');
    return null;
  }
}

/**
 * Send an SMS message via Twilio.
 * Falls back to logging when Twilio is not configured (dev / test).
 */
async function sendSms(phoneNumber, message) {
  const client = createTwilioClient();
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!client || !from) {
    logger.info(`[SMS stub] To: ${phoneNumber} | Message: ${message}`);
    return { stub: true, phoneNumber, message };
  }

  try {
    const result = await client.messages.create({
      body: message,
      from,
      to: phoneNumber,
    });
    logger.info(`SMS sent to ${phoneNumber}: SID=${result.sid}`);
    return result;
  } catch (error) {
    logger.error(`Failed to send SMS to ${phoneNumber}:`, error);
    throw error;
  }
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
