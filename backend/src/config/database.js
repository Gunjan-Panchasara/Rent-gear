'use strict';

const mongoose = require('mongoose');
const logger = require('./logger');

async function connectToDatabase() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/rent-gear';

  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connection established successfully');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB connection error:', error);
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });

  await mongoose.connect(mongoUri, {
    maxPoolSize: 100,       // allow 100 concurrent DB operations (was default 5)
    minPoolSize: 10,        // keep 10 connections warm at all times
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    connectTimeoutMS: 10000,
  });
}

module.exports = { connectToDatabase };
