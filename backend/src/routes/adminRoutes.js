'use strict';

const express = require('express');
const router = express.Router();
const { authenticateUser, authorizeRoles } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/adminController');

// All admin routes require authentication + admin role
router.use(authenticateUser, authorizeRoles('admin'));

// Dashboard / Analytics
router.get('/dashboard', getDashboardStats);

// Users
router.get('/users', listUsers);
router.get('/users/:id', getUserById);
router.post('/users/:id/ban', banUser);
router.post('/users/:id/unban', unbanUser);
router.patch('/users/:id/role', updateUserRole);

// Items
router.get('/items', listAllItems);
router.delete('/items/:id', deleteItem);

// Rentals
router.get('/rentals', listAllRentals);
router.get('/rentals/:id', getRentalById);

// Support Tickets (admin view — full list with all filters)
router.get('/support', listAllTickets);

// Admin Audit Logs
router.get('/logs', getAdminLogs);

module.exports = router;
