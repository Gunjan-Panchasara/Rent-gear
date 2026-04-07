'use strict';

const mongoose = require('mongoose');
const SupportTicket = require('../models/SupportTicket');
const Rental = require('../models/Rental');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const logger = require('../config/logger');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// ─── Create Support Ticket ────────────────────────────────────────────────────

async function createTicket(req, res, next) {
  try {
    const userId = req.user._id;
    const { rentalId, type, priority, subject, description } = req.body;

    if (!type || !subject || !description) {
      return next(new AppError('type, subject, and description are required', 400));
    }

    const validTypes = ['dispute', 'cancellation', 'damage_claim', 'payment_issue', 'general'];
    if (!validTypes.includes(type)) {
      return next(new AppError(`type must be one of: ${validTypes.join(', ')}`, 400));
    }

    const validPriorities = ['low', 'medium', 'high', 'urgent'];
    if (priority && !validPriorities.includes(priority)) {
      return next(new AppError(`priority must be one of: ${validPriorities.join(', ')}`, 400));
    }

    // Validate rental if provided
    let rentalDoc = null;
    if (rentalId) {
      if (!isValidObjectId(rentalId)) {
        return next(new AppError('Invalid rental ID', 400));
      }
      rentalDoc = await Rental.findById(rentalId).lean();
      if (!rentalDoc) return next(new AppError('Rental not found', 404));

      const isParty =
        String(rentalDoc.renter) === String(userId) ||
        String(rentalDoc.owner) === String(userId);
      if (!isParty) {
        return next(new AppError('You are not a party to this rental', 403));
      }
    }

    const ticket = new SupportTicket({
      rental: rentalId || undefined,
      raisedBy: userId,
      type,
      priority: priority || 'medium',
      subject,
      description,
      messages: [
        {
          sender: userId,
          content: description,
          sentAt: new Date(),
          isInternal: false,
        },
      ],
    });

    await ticket.save();

    // If ticket is a dispute, mark the rental as disputed
    if (type === 'dispute' && rentalDoc) {
      await Rental.findByIdAndUpdate(rentalId, {
        isDisputeActive: true,
        status: rentalDoc.status === 'rental_active' ? 'disputed' : rentalDoc.status,
        disputeTicket: ticket._id,
        supportTicketId: ticket._id,
      });
    }

    logger.info(`Support ticket ${ticket.ticketCode} created by user ${userId}`);

    return sendSuccess(res, 201, 'Support ticket created successfully', { ticket });
  } catch (error) {
    next(error);
  }
}

// ─── List User's Tickets ──────────────────────────────────────────────────────

async function listTickets(req, res, next) {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin';
    const { status, type, page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const validStatuses = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];
    const validTypes = ['dispute', 'cancellation', 'damage_claim', 'payment_issue', 'general'];

    if (status && !validStatuses.includes(status)) {
      return next(new AppError(`status must be one of: ${validStatuses.join(', ')}`, 400));
    }
    if (type && !validTypes.includes(type)) {
      return next(new AppError(`type must be one of: ${validTypes.join(', ')}`, 400));
    }

    // Admin sees all tickets; regular users see only their own
    const filter = isAdmin ? {} : { raisedBy: userId };
    if (status) filter.status = status;
    if (type) filter.type = type;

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

// ─── Get Ticket By ID ─────────────────────────────────────────────────────────

async function getTicketById(req, res, next) {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin';
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid ticket ID', 400));
    }

    const ticket = await SupportTicket.findById(id)
      .populate('raisedBy', 'firstName lastName email profilePicture')
      .populate('assignedTo', 'firstName lastName email')
      .populate('rental', 'rentalCode status startDate endDate')
      .populate('resolvedBy', 'firstName lastName')
      .lean();

    if (!ticket) return next(new AppError('Support ticket not found', 404));

    const isOwner = String(ticket.raisedBy._id || ticket.raisedBy) === String(userId);
    if (!isAdmin && !isOwner) {
      return next(new AppError('You do not have access to this ticket', 403));
    }

    // Filter out internal messages for non-admin users
    if (!isAdmin) {
      ticket.messages = (ticket.messages || []).filter((m) => !m.isInternal);
    }

    return sendSuccess(res, 200, 'Support ticket retrieved', { ticket });
  } catch (error) {
    next(error);
  }
}

// ─── Add Message to Ticket ────────────────────────────────────────────────────

async function addMessage(req, res, next) {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin';
    const { id } = req.params;
    const { content, isInternal = false } = req.body;

    if (!content || !content.trim()) {
      return next(new AppError('Message content is required', 400));
    }

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid ticket ID', 400));
    }

    const ticket = await SupportTicket.findById(id);
    if (!ticket) return next(new AppError('Support ticket not found', 404));

    const isOwner = String(ticket.raisedBy) === String(userId);
    if (!isAdmin && !isOwner) {
      return next(new AppError('You do not have access to this ticket', 403));
    }

    if (['resolved', 'closed'].includes(ticket.status)) {
      return next(new AppError('Cannot add messages to a resolved or closed ticket', 400));
    }

    // Only admins can mark messages as internal
    const markInternal = isAdmin && Boolean(isInternal);

    ticket.messages.push({
      sender: userId,
      content: content.trim(),
      sentAt: new Date(),
      isInternal: markInternal,
    });

    // Move ticket to in_progress if it was just open/assigned
    if (ticket.status === 'open' || ticket.status === 'assigned') {
      ticket.status = 'in_progress';
    }

    await ticket.save();

    logger.info(`Message added to ticket ${ticket.ticketCode} by user ${userId}`);

    return sendSuccess(res, 200, 'Message added to ticket', {
      ticketId: ticket._id,
      ticketCode: ticket.ticketCode,
      status: ticket.status,
      messagesCount: ticket.messages.length,
    });
  } catch (error) {
    next(error);
  }
}

// ─── Update Ticket (Admin only) ───────────────────────────────────────────────

async function updateTicket(req, res, next) {
  try {
    const adminId = req.user._id;
    const { id } = req.params;
    const { status, assignedTo, resolutionNotes, priority } = req.body;

    if (!isValidObjectId(id)) {
      return next(new AppError('Invalid ticket ID', 400));
    }

    const ticket = await SupportTicket.findById(id);
    if (!ticket) return next(new AppError('Support ticket not found', 404));

    const validStatuses = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];
    if (status && !validStatuses.includes(status)) {
      return next(new AppError(`status must be one of: ${validStatuses.join(', ')}`, 400));
    }

    if (assignedTo) {
      if (!isValidObjectId(assignedTo)) {
        return next(new AppError('Invalid assignedTo user ID', 400));
      }
      ticket.assignedTo = assignedTo;
      if (ticket.status === 'open') ticket.status = 'assigned';
    }

    if (status) {
      ticket.status = status;
      if (status === 'resolved' || status === 'closed') {
        ticket.resolvedAt = new Date();
        ticket.resolvedBy = adminId;
        if (resolutionNotes) ticket.resolutionNotes = resolutionNotes;

        // Unfreeze escrow if ticket is being resolved and escrow was frozen
        if (ticket.escrowFrozen) {
          ticket.escrowFrozen = false;
          ticket.escrowUnfrozenAt = new Date();
        }

        // Clear dispute flag on associated rental
        if (ticket.rental) {
          await Rental.findByIdAndUpdate(ticket.rental, { isDisputeActive: false });
        }
      }
    }

    if (priority) {
      const validPriorities = ['low', 'medium', 'high', 'urgent'];
      if (!validPriorities.includes(priority)) {
        return next(new AppError(`priority must be one of: ${validPriorities.join(', ')}`, 400));
      }
      ticket.priority = priority;
    }

    if (resolutionNotes) {
      ticket.resolutionNotes = resolutionNotes;
    }

    await ticket.save();

    logger.info(`Ticket ${ticket.ticketCode} updated by admin ${adminId}`);

    return sendSuccess(res, 200, 'Support ticket updated', { ticket });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createTicket,
  listTickets,
  getTicketById,
  addMessage,
  updateTicket,
};
