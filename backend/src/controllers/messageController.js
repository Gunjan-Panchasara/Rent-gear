'use strict';

const mongoose = require('mongoose');
const Message = require('../models/Message');
const Rental = require('../models/Rental');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const logger = require('../config/logger');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Verify the requesting user is either the renter or owner of the rental.
 */
async function assertRentalAccess(rentalId, userId) {
  const rental = await Rental.findById(rentalId);
  if (!rental) throw new AppError('Rental not found', 404);

  const isParty =
    String(rental.renter) === String(userId) ||
    String(rental.owner) === String(userId);

  if (!isParty) throw new AppError('You do not have access to this chat', 403);

  return rental;
}

// ─── Get chat history for a rental ───────────────────────────────────────────

async function getChatHistory(req, res, next) {
  try {
    const userId = req.user._id;
    const { rentalId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    if (!isValidObjectId(rentalId)) {
      return next(new AppError('Invalid rental ID', 400));
    }

    await assertRentalAccess(rentalId, userId);

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [messages, total] = await Promise.all([
      Message.find({ rental: rentalId, isDeleted: false })
        .populate('sender', 'firstName lastName profilePicture')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Message.countDocuments({ rental: rentalId, isDeleted: false }),
    ]);

    // Return in chronological order (oldest first within page)
    messages.reverse();

    return sendSuccess(res, 200, 'Chat history retrieved', {
      messages,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ─── Send a message ───────────────────────────────────────────────────────────

async function sendMessage(req, res, next) {
  try {
    const senderId = req.user._id;
    const { rentalId } = req.params;
    const { content, messageType = 'text', imageUrl } = req.body;

    if (!isValidObjectId(rentalId)) {
      return next(new AppError('Invalid rental ID', 400));
    }

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return next(new AppError('Message content is required', 400));
    }

    if (content.length > 2000) {
      return next(new AppError('Message content cannot exceed 2000 characters', 400));
    }

    const rental = await assertRentalAccess(rentalId, senderId);

    // Determine the receiver (other party)
    const receiverId =
      String(rental.renter) === String(senderId) ? rental.owner : rental.renter;

    const message = await Message.create({
      rental: rentalId,
      sender: senderId,
      receiver: receiverId,
      content: content.trim(),
      messageType,
      imageUrl: messageType === 'image' ? imageUrl : undefined,
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'firstName lastName profilePicture')
      .lean();

    // Broadcast via Socket.io if available
    try {
      const { getIO } = require('../config/socket');
      getIO()
        .to(`rental:${rentalId}`)
        .emit('receive_message', populated);
    } catch {
      // Socket.io not available in test env – ignore
    }

    logger.info(`Message sent in rental ${rentalId} by user ${senderId}`);

    return sendSuccess(res, 201, 'Message sent successfully', { message: populated });
  } catch (error) {
    next(error);
  }
}

// ─── Mark messages as read ────────────────────────────────────────────────────

async function markAsRead(req, res, next) {
  try {
    const userId = req.user._id;
    const { id: messageId } = req.params;

    if (!isValidObjectId(messageId)) {
      return next(new AppError('Invalid message ID', 400));
    }

    const message = await Message.findById(messageId);
    if (!message) return next(new AppError('Message not found', 404));

    if (String(message.receiver) !== String(userId)) {
      return next(new AppError('You can only mark your own received messages as read', 403));
    }

    if (!message.isRead) {
      message.isRead = true;
      message.readAt = new Date();
      await message.save();

      // Notify sender via socket
      try {
        const { getIO } = require('../config/socket');
        getIO()
          .to(`rental:${message.rental}`)
          .emit('message_read', { messageId: message._id, readBy: userId });
      } catch {
        // Socket.io not available – ignore
      }
    }

    return sendSuccess(res, 200, 'Message marked as read', {
      messageId: message._id,
      isRead: message.isRead,
      readAt: message.readAt,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Mark all messages in a rental as read ────────────────────────────────────

async function markRentalMessagesAsRead(req, res, next) {
  try {
    const userId = req.user._id;
    const { rentalId } = req.params;

    if (!isValidObjectId(rentalId)) {
      return next(new AppError('Invalid rental ID', 400));
    }

    await assertRentalAccess(rentalId, userId);

    const now = new Date();
    const result = await Message.updateMany(
      { rental: rentalId, receiver: userId, isRead: false },
      { isRead: true, readAt: now }
    );

    return sendSuccess(res, 200, 'Messages marked as read', {
      updatedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Delete a message (soft delete) ──────────────────────────────────────────

async function deleteMessage(req, res, next) {
  try {
    const userId = req.user._id;
    const { id: messageId } = req.params;

    if (!isValidObjectId(messageId)) {
      return next(new AppError('Invalid message ID', 400));
    }

    const message = await Message.findById(messageId);
    if (!message) return next(new AppError('Message not found', 404));

    if (String(message.sender) !== String(userId)) {
      return next(new AppError('You can only delete your own messages', 403));
    }

    if (message.isDeleted) {
      return next(new AppError('Message already deleted', 400));
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    await message.save();

    return sendSuccess(res, 200, 'Message deleted successfully', { messageId: message._id });
  } catch (error) {
    next(error);
  }
}

// ─── Search messages ──────────────────────────────────────────────────────────

async function searchMessages(req, res, next) {
  try {
    const userId = req.user._id;
    const { q, rentalId } = req.query;

    if (!q || q.trim().length < 2) {
      return next(new AppError('Search query must be at least 2 characters', 400));
    }

    const filter = {
      $or: [{ sender: userId }, { receiver: userId }],
      isDeleted: false,
      content: { $regex: q.trim(), $options: 'i' },
    };

    if (rentalId) {
      if (!isValidObjectId(rentalId)) {
        return next(new AppError('Invalid rental ID', 400));
      }
      filter.rental = rentalId;
    }

    const messages = await Message.find(filter)
      .populate('sender', 'firstName lastName profilePicture')
      .populate('rental', 'rentalCode')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return sendSuccess(res, 200, 'Search results', { messages, query: q });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getChatHistory,
  sendMessage,
  markAsRead,
  markRentalMessagesAsRead,
  deleteMessage,
  searchMessages,
};
