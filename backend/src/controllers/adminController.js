'use strict';

const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Rental = require('../models/Rental');
const SupportTicket = require('../models/SupportTicket');
const AdminLog = require('../models/AdminLog');
const PlatformMetric = require('../models/PlatformMetric');
const EscrowPayment = require('../models/EscrowPayment');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const { clearAuthCache } = require('../middleware/authMiddleware');
const logger = require('../config/logger');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function logAdminAction(adminId, action, entityType, entityId, details, req) {
  try {
    await AdminLog.create({
      admin: adminId,
      action,
      entityType,
      entityId,
      details,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  } catch (e) {
    logger.error('Failed to write admin log', e);
  }
}

// ─── Analytics / Dashboard ────────────────────────────────────────────────────

async function getDashboardStats(req, res, next) {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newUsersToday,
      bannedUsers,
      totalItems,
      activeItems,
      totalRentals,
      activeRentals,
      completedRentals,
      disputedRentals,
      openTickets,
      revenueAgg,
      escrowAgg,
      recentMetrics,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: startOfToday } }),
      User.countDocuments({ isBanned: true }),
      Item.countDocuments(),
      Item.countDocuments({ isAvailable: true }),
      Rental.countDocuments(),
      Rental.countDocuments({ status: 'rental_active' }),
      Rental.countDocuments({ status: 'payment_released' }),
      Rental.countDocuments({ status: 'disputed' }),
      SupportTicket.countDocuments({ status: { $in: ['open', 'assigned', 'in_progress'] } }),
      Rental.aggregate([
        { $match: { status: 'payment_released' } },
        { $group: { _id: null, total: { $sum: '$platformFeeAmount' } } },
      ]),
      EscrowPayment.aggregate([
        { $match: { status: { $in: ['authorized', 'captured', 'held'] } } },
        { $group: { _id: null, total: { $sum: '$totalAmountPaid' } } },
      ]),
      PlatformMetric.find({ date: { $gte: thirtyDaysAgo } }).sort({ date: 1 }).lean(),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;
    const escrowHeld = escrowAgg[0]?.total || 0;

    // Rentals by status breakdown
    const rentalsByStatus = await Rental.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // New users last 30 days (daily)
    const newUsersChart = await User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Revenue last 30 days (daily)
    const revenueChart = await Rental.aggregate([
      { $match: { status: 'payment_released', paymentReleasedAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paymentReleasedAt' } },
          revenue: { $sum: '$platformFeeAmount' },
          rentals: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return sendSuccess(res, 200, 'Dashboard stats retrieved', {
      overview: {
        totalUsers,
        newUsersToday,
        bannedUsers,
        totalItems,
        activeItems,
        totalRentals,
        activeRentals,
        completedRentals,
        disputedRentals,
        openTickets,
        totalRevenue,
        escrowHeld,
      },
      rentalsByStatus,
      charts: { newUsersChart, revenueChart },
      recentMetrics,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Users ────────────────────────────────────────────────────────────────────

async function listUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, search, role, isBanned, isEmailVerified } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) filter.role = role;
    if (isBanned !== undefined) filter.isBanned = isBanned === 'true';
    if (isEmailVerified !== undefined) filter.isEmailVerified = isEmailVerified === 'true';

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash -refreshTokens -emailVerificationToken -phoneOtp -passwordResetToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Users retrieved', {
      users,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
}

async function getUserById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError('Invalid user ID', 400));

    const user = await User.findById(id)
      .select('-passwordHash -refreshTokens -emailVerificationToken -phoneOtp -passwordResetToken')
      .lean();
    if (!user) return next(new AppError('User not found', 404));

    const [rentalCount, itemCount, ticketCount] = await Promise.all([
      Rental.countDocuments({ $or: [{ renter: id }, { owner: id }] }),
      Item.countDocuments({ owner: id }),
      SupportTicket.countDocuments({ raisedBy: id }),
    ]);

    return sendSuccess(res, 200, 'User retrieved', { user, stats: { rentalCount, itemCount, ticketCount } });
  } catch (error) {
    next(error);
  }
}

async function banUser(req, res, next) {
  try {
    const adminId = req.user._id;
    const { id } = req.params;
    const { reason } = req.body;

    if (!isValidObjectId(id)) return next(new AppError('Invalid user ID', 400));
    if (!reason) return next(new AppError('Ban reason is required', 400));
    if (String(id) === String(adminId)) return next(new AppError('Cannot ban yourself', 400));

    const user = await User.findById(id);
    if (!user) return next(new AppError('User not found', 404));
    if (user.role === 'admin') return next(new AppError('Cannot ban another admin', 403));

    user.isBanned = true;
    user.banReason = reason;
    user.bannedAt = new Date();
    user.bannedBy = adminId;
    await user.save();
    await clearAuthCache(id);

    await logAdminAction(adminId, 'BAN_USER', 'User', id, { reason }, req);
    logger.info(`Admin ${adminId} banned user ${id}`);

    return sendSuccess(res, 200, 'User banned successfully', { userId: id });
  } catch (error) {
    next(error);
  }
}

async function unbanUser(req, res, next) {
  try {
    const adminId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError('Invalid user ID', 400));

    const user = await User.findById(id);
    if (!user) return next(new AppError('User not found', 404));

    user.isBanned = false;
    user.banReason = undefined;
    user.bannedAt = undefined;
    user.bannedBy = undefined;
    await user.save();
    await clearAuthCache(id);

    await logAdminAction(adminId, 'UNBAN_USER', 'User', id, {}, req);
    return sendSuccess(res, 200, 'User unbanned successfully', { userId: id });
  } catch (error) {
    next(error);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const adminId = req.user._id;
    const { id } = req.params;
    const { role } = req.body;

    if (!isValidObjectId(id)) return next(new AppError('Invalid user ID', 400));
    if (!['user', 'support', 'admin'].includes(role)) return next(new AppError('Invalid role', 400));
    if (String(id) === String(adminId)) return next(new AppError('Cannot change your own role', 400));

    const user = await User.findByIdAndUpdate(id, { role }, { new: true }).select('firstName lastName email role');
    if (!user) return next(new AppError('User not found', 404));
    await clearAuthCache(id);

    await logAdminAction(adminId, 'UPDATE_USER_ROLE', 'User', id, { role }, req);
    return sendSuccess(res, 200, 'User role updated', { user });
  } catch (error) {
    next(error);
  }
}

// ─── Items ────────────────────────────────────────────────────────────────────

async function listAllItems(req, res, next) {
  try {
    const { page = 1, limit = 20, search, category, isAvailable } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (search) filter.$text = { $search: search };
    if (category) filter.category = category;
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';

    const [items, total] = await Promise.all([
      Item.find(filter)
        .populate('owner', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Item.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Items retrieved', {
      items,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
}

async function deleteItem(req, res, next) {
  try {
    const adminId = req.user._id;
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError('Invalid item ID', 400));

    const item = await Item.findByIdAndDelete(id);
    if (!item) return next(new AppError('Item not found', 404));

    await logAdminAction(adminId, 'DELETE_ITEM', 'Item', id, { title: item.title }, req);
    return sendSuccess(res, 200, 'Item deleted', { itemId: id });
  } catch (error) {
    next(error);
  }
}

// ─── Rentals ──────────────────────────────────────────────────────────────────

async function listAllRentals(req, res, next) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (status) filter.status = status;

    const [rentals, total] = await Promise.all([
      Rental.find(filter)
        .populate('renter', 'firstName lastName email')
        .populate('owner', 'firstName lastName email')
        .populate('item', 'title category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Rental.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Rentals retrieved', {
      rentals,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
}

async function getRentalById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError('Invalid rental ID', 400));

    const rental = await Rental.findById(id)
      .populate('renter', 'firstName lastName email phoneNumber')
      .populate('owner', 'firstName lastName email phoneNumber')
      .populate('item', 'title category images pricePerDay')
      .populate('escrowPayment')
      .lean();

    if (!rental) return next(new AppError('Rental not found', 404));
    return sendSuccess(res, 200, 'Rental retrieved', { rental });
  } catch (error) {
    next(error);
  }
}

// ─── Support Tickets ──────────────────────────────────────────────────────────

async function listAllTickets(req, res, next) {
  try {
    const { page = 1, limit = 20, status, type, priority } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (priority) filter.priority = priority;

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter)
        .populate('raisedBy', 'firstName lastName email')
        .populate('assignedTo', 'firstName lastName')
        .populate('rental', 'rentalCode status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      SupportTicket.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Support tickets retrieved', {
      tickets,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Admin Logs ───────────────────────────────────────────────────────────────

async function getAdminLogs(req, res, next) {
  try {
    const { page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      AdminLog.find()
        .populate('admin', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      AdminLog.countDocuments(),
    ]);

    return sendSuccess(res, 200, 'Admin logs retrieved', {
      logs,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardStats,
  listUsers,
  getUserById,
  banUser,
  unbanUser,
  updateUserRole,
  listAllItems,
  deleteItem,
  listAllRentals,
  getRentalById,
  listAllTickets,
  getAdminLogs,
};
