'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { generateOtp, hashOtp } = require('../utils/otpUtils');

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;
const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 10;

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true },
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
    latitude: { type: Number },
    longitude: { type: Number },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false }
);

const refreshTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phoneNumber: { type: String, trim: true },
    profilePicture: { type: String, default: '' },
    verificationLevel: {
      type: String,
      enum: ['unverified', 'phone_email_verified', 'fully_verified'],
      default: 'unverified',
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpiry: { type: Date, select: false },
    phoneOtp: { type: String, select: false },
    phoneOtpExpiry: { type: Date, select: false },
    refreshTokens: { type: [refreshTokenSchema], select: false, default: [] },
    passwordResetToken: { type: String, select: false },
    passwordResetExpiry: { type: Date, select: false },
    addresses: { type: [addressSchema], default: [] },
    trustScore: { type: Number, default: 50, min: 0, max: 100 },
    totalRentalsAsOwner: { type: Number, default: 0 },
    totalRentalsAsRenter: { type: Number, default: 0 },
    averageRatingAsOwner: { type: Number, default: 0 },
    averageRatingAsRenter: { type: Number, default: 0 },
    totalReviewsAsOwner: { type: Number, default: 0 },
    totalReviewsAsRenter: { type: Number, default: 0 },
    responseTimeMinutes: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isBanned: { type: Boolean, default: false },
    banReason: { type: String },
    bannedAt: { type: Date },
    bannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }],
    role: { type: String, enum: ['user', 'support', 'admin'], default: 'user' },
    /** Web push device tokens (Firebase Cloud Messaging) — max length enforced in controller */
    fcmDeviceTokens: {
      type: [
        {
          token: { type: String, required: true },
          userAgent: { type: String, trim: true, default: '' },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ phoneNumber: 1 });
userSchema.index({ verificationLevel: 1 });
userSchema.index({ isBanned: 1 });
userSchema.index({ 'fcmDeviceTokens.token': 1 });

// Virtual: full name
userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Hash password before saving if it was modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, SALT_ROUNDS);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.generateEmailVerificationToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.emailVerificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  return rawToken; // Return unhashed token to send in email
};

userSchema.methods.generatePhoneOtp = async function () {
  const otp = generateOtp();
  this.phoneOtp = await hashOtp(otp);
  this.phoneOtpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  return otp; // Return plain OTP to send via SMS
};

userSchema.methods.generatePasswordResetToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.passwordResetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  return rawToken;
};

userSchema.statics.findByEmail = function (email) {
  return this.findOne({ email: email.toLowerCase().trim() });
};

module.exports = mongoose.model('User', userSchema);
