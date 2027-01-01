'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/responseHandler');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/tokenUtils');
const { AppError } = require('../middleware/errorMiddleware');
const { clearAuthCache } = require('../middleware/authMiddleware');
const { emailQueue } = require('../config/queues');
const { sendPhoneOtp, verifyPhoneOtp } = require('../services/otpService');
const logger = require('../config/logger');

const MAX_REFRESH_TOKENS = 5;
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function setRefreshTokenCookie(res, token) {
  res.cookie('refreshToken', token, COOKIE_OPTIONS);
}

function clearRefreshTokenCookie(res) {
  res.clearCookie('refreshToken', { httpOnly: true, sameSite: 'strict' });
}

async function register(req, res, next) {
  try {
    const { firstName, lastName, email, password } = req.body;

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return next(new AppError('An account with this email already exists', 400));
    }

    const newUser = new User({ firstName, lastName, email, passwordHash: password });
    const verificationToken = newUser.generateEmailVerificationToken();
    await newUser.save();

    const accessToken = generateAccessToken(newUser._id, newUser.role);
    const refreshToken = generateRefreshToken(newUser._id);

    const userWithTokens = await User.findById(newUser._id).select('+refreshTokens');
    userWithTokens.refreshTokens.push({ token: hashRefreshToken(refreshToken) });
    await userWithTokens.save({ validateModifiedOnly: true });

    setRefreshTokenCookie(res, refreshToken);

    await emailQueue.add({ type: 'welcome', userId: newUser._id.toString() });
    await emailQueue.add({
      type: 'verify_email',
      userId: newUser._id.toString(),
      token: verificationToken,
      email: newUser.email,
      firstName: newUser.firstName,
    });

    logger.info(`New user registered: ${newUser.email}`);

    return sendSuccess(res, 201, 'Registration successful. Please verify your email.', {
      user: {
        _id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        role: newUser.role,
        verificationLevel: newUser.verificationLevel,
        isEmailVerified: newUser.isEmailVerified,
        createdAt: newUser.createdAt,
      },
      accessToken,
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findByEmail(email).select('+passwordHash +refreshTokens');
    if (!user) {
      return next(new AppError('Invalid email or password', 401));
    }

    if (user.isBanned) {
      return next(new AppError(`Your account has been suspended. Reason: ${user.banReason || 'Policy violation'}`, 403));
    }

    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated', 401));
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return next(new AppError('Invalid email or password', 401));
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    if (user.refreshTokens.length >= MAX_REFRESH_TOKENS) {
      const keepCount = MAX_REFRESH_TOKENS - 1;
      user.refreshTokens = user.refreshTokens.slice(-keepCount);
    }
    user.refreshTokens.push({ token: hashRefreshToken(refreshToken) });
    await user.save({ validateModifiedOnly: true });

    setRefreshTokenCookie(res, refreshToken);

    logger.info(`User logged in: ${user.email}`);

    return sendSuccess(res, 200, 'Login successful', {
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        verificationLevel: user.verificationLevel,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        profilePicture: user.profilePicture,
        trustScore: user.trustScore,
      },
      accessToken,
    });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (incomingToken) {
      const hashedIncoming = hashRefreshToken(incomingToken);
      const userWithTokens = await User.findById(req.user._id).select('+refreshTokens');
      if (userWithTokens) {
        userWithTokens.refreshTokens = userWithTokens.refreshTokens.filter(
          (entry) => entry.token !== hashedIncoming
        );
        await userWithTokens.save({ validateModifiedOnly: true });
      }
    }

    clearRefreshTokenCookie(res);
    return sendSuccess(res, 200, 'Logged out successfully', null);
  } catch (error) {
    next(error);
  }
}

async function refreshAccessToken(req, res, next) {
  try {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingToken) {
      return next(new AppError('Refresh token is required', 401));
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingToken);
    } catch {
      return next(new AppError('Invalid or expired refresh token', 401));
    }

    const user = await User.findById(decoded.userId).select('+refreshTokens');
    if (!user) {
      return next(new AppError('User not found', 401));
    }

    const tokenExists = user.refreshTokens.some((entry) => entry.token === hashRefreshToken(incomingToken));
    if (!tokenExists) {
      return next(new AppError('Refresh token has been revoked', 401));
    }

    const newAccessToken = generateAccessToken(user._id, user.role);

    return sendSuccess(res, 200, 'Access token refreshed', { accessToken: newAccessToken });
  } catch (error) {
    next(error);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { token } = req.params;
    if (!token) return next(new AppError('Verification token is missing', 400));

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({ emailVerificationToken: hashedToken })
      .select('+emailVerificationToken +emailVerificationExpiry');

    if (!user) {
      return next(new AppError('Email verification link is invalid or has expired', 400));
    }

    if (user.emailVerificationExpiry < Date.now()) {
      return next(new AppError('Verification link has expired. Please request a new one from your profile.', 400));
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;
    if (user.isPhoneVerified) user.verificationLevel = 'phone_email_verified';

    await user.save({ validateModifiedOnly: true });
    await clearAuthCache(user._id);

    logger.info(`Email verified for user: ${user.email}`);
    return sendSuccess(res, 200, 'Email verified successfully', null);
  } catch (error) {
    next(error);
  }
}

async function sendPhoneOtpHandler(req, res, next) {
  try {
    const { phoneNumber } = req.body;
    const user = req.user;

    if (user.isPhoneVerified) {
      return next(new AppError('Phone number is already verified', 400));
    }

    const result = await sendPhoneOtp(user, phoneNumber);

    const responseData = { phoneNumber };

    if (result.mock) {
      responseData.otp = result.otp;
      responseData.note = 'OTP returned in development mode only';
    }

    return sendSuccess(res, 200, 'OTP sent successfully', responseData);
  } catch (error) {
    next(error);
  }
}

async function verifyPhoneOtpHandler(req, res, next) {
  try {
    const { otp } = req.body;
    const userWithOtp = await User.findById(req.user._id).select('+phoneOtp +phoneOtpExpiry');

    if (!userWithOtp) {
      return next(new AppError('User not found', 404));
    }

    const result = await verifyPhoneOtp(userWithOtp, otp);
    if (!result.valid) {
      return next(new AppError(result.reason, 400));
    }

    userWithOtp.isPhoneVerified = true;
    userWithOtp.phoneOtp = undefined;
    userWithOtp.phoneOtpExpiry = undefined;

    if (userWithOtp.isEmailVerified) {
      userWithOtp.verificationLevel = 'phone_email_verified';
    }

    await userWithOtp.save({ validateModifiedOnly: true });
    await clearAuthCache(userWithOtp._id);

    logger.info(`Phone verified for user: ${userWithOtp.email}`);
    return sendSuccess(res, 200, 'Phone number verified successfully', null);
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;

    const user = await User.findByEmail(email);
    if (user) {
      const resetToken = user.generatePasswordResetToken();
      await user.save({ validateModifiedOnly: true });

      await emailQueue.add({
        type: 'password_reset',
        email: user.email,
        firstName: user.firstName,
        token: resetToken,
      });

      logger.info(`Password reset requested for: ${user.email}`);
    }

    return sendSuccess(
      res,
      200,
      'If an account exists with that email, a password reset link has been sent.',
      null
    );
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || password.length < 8) {
      return next(new AppError('Password must be at least 8 characters long', 400));
    }

    if (!/(?=.*[a-zA-Z])(?=.*[0-9])/.test(password)) {
      return next(new AppError('Password must contain at least one letter and one number', 400));
    }

    if (password !== confirmPassword) {
      return next(new AppError('Passwords do not match', 400));
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpiry: { $gt: Date.now() },
    }).select('+passwordResetToken +passwordResetExpiry +passwordHash +refreshTokens');

    if (!user) {
      return next(new AppError('Password reset link is invalid or has expired', 400));
    }

    user.passwordHash = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpiry = undefined;
    user.refreshTokens = [];
    await user.save();
    await clearAuthCache(user._id);
    clearRefreshTokenCookie(res);

    logger.info(`Password reset for user: ${user.email}`);
    return sendSuccess(res, 200, 'Password reset successfully. Please log in with your new password.', null);
  } catch (error) {
    next(error);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = req.user;
    return sendSuccess(res, 200, 'Profile retrieved successfully', {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      profilePicture: user.profilePicture,
      verificationLevel: user.verificationLevel,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      role: user.role,
      trustScore: user.trustScore,
      totalRentalsAsOwner: user.totalRentalsAsOwner,
      totalRentalsAsRenter: user.totalRentalsAsRenter,
      averageRatingAsOwner: user.averageRatingAsOwner,
      averageRatingAsRenter: user.averageRatingAsRenter,
      addresses: user.addresses,
      wishlist: user.wishlist,
      createdAt: user.createdAt,
    });
  } catch (error) {
    next(error);
  }
}

async function resendVerificationEmail(req, res, next) {
  try {
    const user = req.user;

    if (user.isEmailVerified) {
      return next(new AppError('Your email is already verified', 400));
    }

    const fullUser = await User.findById(user._id).select('+emailVerificationToken +emailVerificationExpiry');
    const verificationToken = fullUser.generateEmailVerificationToken();
    await fullUser.save({ validateModifiedOnly: true });

    await emailQueue.add({
      type: 'verify_email',
      userId: fullUser._id.toString(),
      token: verificationToken,
      email: fullUser.email,
      firstName: fullUser.firstName,
    });

    logger.info(`Verification email resent to: ${fullUser.email}`);
    return sendSuccess(res, 200, 'Verification email sent. Please check your inbox.', null);
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return next(new AppError('All password fields are required', 400));
    }

    if (newPassword.length < 8) {
      return next(new AppError('New password must be at least 8 characters long', 400));
    }

    if (!/(?=.*[a-zA-Z])(?=.*[0-9])/.test(newPassword)) {
      return next(new AppError('New password must contain at least one letter and one number', 400));
    }

    if (newPassword !== confirmNewPassword) {
      return next(new AppError('New passwords do not match', 400));
    }

    const userWithPassword = await User.findById(req.user._id).select('+passwordHash +refreshTokens');
    const isCurrentPasswordValid = await userWithPassword.comparePassword(currentPassword);

    if (!isCurrentPasswordValid) {
      return next(new AppError('Current password is incorrect', 401));
    }

    userWithPassword.passwordHash = newPassword;
    userWithPassword.refreshTokens = [];
    await userWithPassword.save();
    await clearAuthCache(req.user._id);
    clearRefreshTokenCookie(res);

    logger.info(`Password changed for user: ${req.user.email}`);
    return sendSuccess(res, 200, 'Password changed successfully', null);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  logout,
  refreshAccessToken,
  verifyEmail,
  resendVerificationEmail,
  sendPhoneOtp: sendPhoneOtpHandler,
  verifyPhoneOtp: verifyPhoneOtpHandler,
  forgotPassword,
  resetPassword,
  getProfile,
  changePassword,
};
