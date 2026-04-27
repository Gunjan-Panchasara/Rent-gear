'use strict';

const { verifyOtp } = require('../utils/otpUtils');
const logger = require('../config/logger');

/**
 * Send a phone OTP to the given number.
 * In development/test mode this logs the OTP and returns it instead of calling Twilio,
 * making local development and automated tests easy to work with.
 */
async function sendPhoneOtp(user, phoneNumber) {
  const otp = await user.generatePhoneOtp();
  user.phoneNumber = phoneNumber;
  await user.save({ validateModifiedOnly: true });

  if (process.env.NODE_ENV !== 'production') {
    logger.info(`[DEV OTP] Phone: ${phoneNumber} | OTP: ${otp}`);
    return { otp, mock: true };
  }

  // Production: send via Twilio
  try {
    const twilio = require('twilio');
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      body: `Your RentGear OTP is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+91${phoneNumber}`,
    });
    logger.info(`OTP sent via Twilio to +91${phoneNumber}`);
  } catch (error) {
    logger.error('Failed to send OTP via Twilio:', error);
    throw error;
  }

  return { mock: false };
}

/**
 * Verify the OTP provided by the user against the stored hash.
 */
async function verifyPhoneOtp(user, otp) {
  if (!user.phoneOtp || !user.phoneOtpExpiry) {
    return { valid: false, reason: 'No OTP found. Please request a new one.' };
  }

  if (new Date() > user.phoneOtpExpiry) {
    return { valid: false, reason: 'OTP has expired. Please request a new one.' };
  }

  const isMatch = await verifyOtp(otp, user.phoneOtp);
  if (!isMatch) {
    return { valid: false, reason: 'Invalid OTP. Please try again.' };
  }

  return { valid: true };
}

module.exports = { sendPhoneOtp, verifyPhoneOtp };
