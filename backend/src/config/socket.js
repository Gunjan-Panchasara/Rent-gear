'use strict';

const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const Redis = require('ioredis');
const { verifyAccessToken } = require('../utils/tokenUtils');
const logger = require('./logger');

let ioInstance = null;
let pubClientRef = null;
let subClientRef = null;

function initializeSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('REDIS_URL is required for clustered Socket.io in production');
    }
    logger.warn('Socket.io is using the in-memory adapter because REDIS_URL is not configured');
  } else {
    const pubClient = new Redis(redisUrl);
    const subClient = pubClient.duplicate();
    pubClientRef = pubClient;
    subClientRef = subClient;
    pubClient.on('error', (error) => logger.error('Socket.io Redis publisher error:', error));
    subClient.on('error', (error) => logger.error('Socket.io Redis subscriber error:', error));
    ioInstance.adapter(createAdapter(pubClient, subClient));
    logger.info('Socket.io Redis adapter configured');
  }

  // Authenticate socket connections via JWT in handshake auth
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    try {
      const decoded = verifyAccessToken(token);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch (error) {
      next(new Error('Invalid or expired token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    logger.info(`Socket connected: userId=${socket.userId}`);

    // Join user to their personal notification room
    socket.join(`user:${socket.userId}`);

    // Join a rental-specific chat room (validates access server-side)
    socket.on('join_room', async (rentalId) => {
      try {
        const Rental = require('../models/Rental');
        const rental = await Rental.findById(rentalId).lean();
        if (!rental) return;

        const isParty =
          String(rental.renter) === String(socket.userId) ||
          String(rental.owner) === String(socket.userId);

        if (!isParty) return;

        socket.join(`rental:${rentalId}`);
        logger.debug(`User ${socket.userId} joined rental room ${rentalId}`);

        // Emit online status to the room
        socket.to(`rental:${rentalId}`).emit('user_online', { userId: socket.userId });
      } catch (err) {
        logger.error('join_room error:', err);
      }
    });

    // Handle outgoing chat messages – persist to MongoDB
    socket.on('send_message', async (payload) => {
      try {
        const { rentalId, content, messageType, imageUrl } = payload;
        if (!rentalId || !content) return;

        const Rental = require('../models/Rental');
        const Message = require('../models/Message');

        const rental = await Rental.findById(rentalId).lean();
        if (!rental) return;

        const isParty =
          String(rental.renter) === String(socket.userId) ||
          String(rental.owner) === String(socket.userId);
        if (!isParty) return;

        const receiverId =
          String(rental.renter) === String(socket.userId) ? rental.owner : rental.renter;

        const message = await Message.create({
          rental: rentalId,
          sender: socket.userId,
          receiver: receiverId,
          content: String(content).slice(0, 2000),
          messageType: messageType || 'text',
          imageUrl: messageType === 'image' ? imageUrl : undefined,
        });

        const populated = await Message.findById(message._id)
          .populate('sender', 'firstName lastName profilePicture')
          .lean();

        ioInstance.to(`rental:${rentalId}`).emit('receive_message', populated);
      } catch (err) {
        logger.error('send_message socket error:', err);
        socket.emit('chat_error', { message: 'Failed to send message' });
      }
    });

    // Typing indicators
    socket.on('typing_start', ({ rentalId }) => {
      socket.to(`rental:${rentalId}`).emit('user_typing', { userId: socket.userId });
    });

    socket.on('typing_stop', ({ rentalId }) => {
      socket.to(`rental:${rentalId}`).emit('user_stopped_typing', { userId: socket.userId });
    });

    // Mark messages as read
    socket.on('mark_read', async ({ rentalId }) => {
      try {
        const Message = require('../models/Message');
        const now = new Date();
        await Message.updateMany(
          { rental: rentalId, receiver: socket.userId, isRead: false },
          { isRead: true, readAt: now }
        );
        socket.to(`rental:${rentalId}`).emit('messages_read', {
          readBy: socket.userId,
          rentalId,
        });
      } catch (err) {
        logger.error('mark_read socket error:', err);
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: userId=${socket.userId}`);
      // Broadcast offline status to all rooms the socket was in
      socket.rooms.forEach((room) => {
        if (room.startsWith('rental:')) {
          socket.to(room).emit('user_offline', { userId: socket.userId });
        }
      });
    });
  });

  logger.info('Socket.io initialized');
  return ioInstance;
}

function getIO() {
  if (!ioInstance) {
    throw new Error('Socket.io has not been initialized. Call initializeSocket first.');
  }
  return ioInstance;
}

async function closeSocket() {
  if (ioInstance) {
    await new Promise((resolve) => ioInstance.close(resolve));
    ioInstance = null;
  }
  if (pubClientRef) { try { await pubClientRef.quit(); } catch {} pubClientRef = null; }
  if (subClientRef) { try { await subClientRef.quit(); } catch {} subClientRef = null; }
}

module.exports = { initializeSocket, getIO, closeSocket };
