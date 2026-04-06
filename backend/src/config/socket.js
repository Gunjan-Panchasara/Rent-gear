'use strict';

const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/tokenUtils');
const logger = require('./logger');

let ioInstance = null;

function initializeSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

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

    // Join a rental-specific chat room
    socket.on('join_room', (rentalId) => {
      socket.join(`rental:${rentalId}`);
      logger.debug(`User ${socket.userId} joined rental room ${rentalId}`);
    });

    // Handle outgoing chat messages
    socket.on('send_message', (payload) => {
      const { rentalId, content, messageType, imageUrl } = payload;
      if (!rentalId || !content) return;

      ioInstance.to(`rental:${rentalId}`).emit('receive_message', {
        rentalId,
        senderId: socket.userId,
        content,
        messageType: messageType || 'text',
        imageUrl: imageUrl || null,
        sentAt: new Date().toISOString(),
      });
    });

    // Typing indicators
    socket.on('typing_start', ({ rentalId }) => {
      socket.to(`rental:${rentalId}`).emit('user_typing', { userId: socket.userId });
    });

    socket.on('typing_stop', ({ rentalId }) => {
      socket.to(`rental:${rentalId}`).emit('user_stopped_typing', { userId: socket.userId });
    });

    // Mark messages as read
    socket.on('mark_read', ({ rentalId }) => {
      socket.to(`rental:${rentalId}`).emit('messages_read', {
        readBy: socket.userId,
        rentalId,
      });
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: userId=${socket.userId}`);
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

module.exports = { initializeSocket, getIO };
