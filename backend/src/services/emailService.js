'use strict';

const nodemailer = require('nodemailer');
const logger = require('../config/logger');

function createTransporter() {
  if (process.env.NODE_ENV === 'test') {
    // Use ethereal-like stub for tests
    return nodemailer.createTransport({ jsonTransport: true });
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendEmail({ to, subject, html }) {
  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"${process.env.FROM_NAME || 'RentGear'}" <${process.env.FROM_EMAIL || 'noreply@rentgear.com'}>`,
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${subject} [messageId: ${info.messageId}]`);
    return info;
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    throw error;
  }
}

async function sendWelcomeEmail(user) {
  const html = `
    <h1>Welcome to RentGear, ${user.firstName}!</h1>
    <p>We're thrilled to have you on board. RentGear is India's leading P2P rental marketplace.</p>
    <p>You can now browse items, list your own gear, and start renting!</p>
    <p>Happy Renting,<br/>The RentGear Team</p>
  `;
  return sendEmail({ to: user.email, subject: 'Welcome to RentGear!', html });
}

async function sendEmailVerificationEmail(user, token) {
  const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/verify-email/${token}`;
  const html = `
    <h1>Verify Your Email Address</h1>
    <p>Hi ${user.firstName},</p>
    <p>Please click the link below to verify your email address. This link expires in 24 hours.</p>
    <a href="${verificationUrl}" style="display:inline-block;padding:12px 24px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:6px;">Verify Email</a>
    <p>If you did not create an account, please ignore this email.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: user.email, subject: 'Verify your RentGear email address', html });
}

async function sendPasswordResetEmail(user, token) {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/reset-password/${token}`;
  const html = `
    <h1>Reset Your Password</h1>
    <p>Hi ${user.firstName},</p>
    <p>You requested a password reset. Click the link below to create a new password. This link expires in 1 hour.</p>
    <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#4F46E5;color:#fff;text-decoration:none;border-radius:6px;">Reset Password</a>
    <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: user.email, subject: 'Reset your RentGear password', html });
}

async function sendRentalRequestEmail(owner, rental, item) {
  const html = `
    <h1>New Rental Request</h1>
    <p>Hi ${owner.firstName},</p>
    <p>You have received a new rental request for <strong>${item.title}</strong>.</p>
    <p><strong>Rental Code:</strong> ${rental.rentalCode}</p>
    <p><strong>From:</strong> ${new Date(rental.startDate).toDateString()}</p>
    <p><strong>To:</strong> ${new Date(rental.endDate).toDateString()}</p>
    <p><strong>Total Days:</strong> ${rental.totalDays}</p>
    <p><strong>Total Amount:</strong> ₹${rental.totalRentalAmount}</p>
    <p>Please log in to accept or reject this request within 24 hours.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: owner.email, subject: `New rental request: ${rental.rentalCode}`, html });
}

async function sendRentalAcceptedEmail(renter, rental) {
  const html = `
    <h1>Your Rental Request Was Accepted!</h1>
    <p>Hi ${renter.firstName},</p>
    <p>Great news! Your rental request <strong>${rental.rentalCode}</strong> has been accepted.</p>
    <p>Please complete the escrow payment within <strong>15 minutes</strong> to confirm your booking.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: renter.email, subject: `Rental accepted: ${rental.rentalCode}`, html });
}

async function sendRentalRejectedEmail(renter, rental) {
  const html = `
    <h1>Rental Request Update</h1>
    <p>Hi ${renter.firstName},</p>
    <p>Unfortunately, your rental request <strong>${rental.rentalCode}</strong> was not accepted by the owner.</p>
    <p>Don't worry — there are many other great items on RentGear!</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: renter.email, subject: `Rental not accepted: ${rental.rentalCode}`, html });
}

async function sendPaymentConfirmationEmail(renter, rental, escrow) {
  const html = `
    <h1>Payment Confirmed</h1>
    <p>Hi ${renter.firstName},</p>
    <p>Your payment of <strong>₹${escrow.totalAmountPaid}</strong> for rental <strong>${rental.rentalCode}</strong> has been received and is safely held in escrow.</p>
    <p>You can now pick up the item on your agreed start date.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: renter.email, subject: `Payment confirmed: ${rental.rentalCode}`, html });
}

async function sendPaymentReleasedEmail(owner, rental, escrow) {
  const html = `
    <h1>Payment Released to You</h1>
    <p>Hi ${owner.firstName},</p>
    <p>The payment for rental <strong>${rental.rentalCode}</strong> has been released.</p>
    <p><strong>Amount:</strong> ₹${escrow.ownerPayoutAmount}</p>
    <p>Funds will appear in your account within 3-5 business days.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: owner.email, subject: `Payment released: ${rental.rentalCode}`, html });
}

async function sendOtpEmail(user, otp) {
  const html = `
    <h1>Your OTP Code</h1>
    <p>Hi ${user.firstName},</p>
    <p>Your OTP for phone verification is: <strong style="font-size:24px;letter-spacing:4px;">${otp}</strong></p>
    <p>This code expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.</p>
    <p>Do not share this code with anyone.</p>
    <p>The RentGear Team</p>
  `;
  return sendEmail({ to: user.email, subject: 'Your RentGear OTP Code', html });
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendEmailVerificationEmail,
  sendPasswordResetEmail,
  sendRentalRequestEmail,
  sendRentalAcceptedEmail,
  sendRentalRejectedEmail,
  sendPaymentConfirmationEmail,
  sendPaymentReleasedEmail,
  sendOtpEmail,
};
