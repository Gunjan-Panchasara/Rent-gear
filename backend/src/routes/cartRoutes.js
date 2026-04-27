'use strict';

const express = require('express');
const router = express.Router();
const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require('../controllers/cartController');
const { authenticateUser } = require('../middleware/authMiddleware');

// All cart routes require authentication
router.use(authenticateUser);

router.get('/', getCart);
router.post('/', addToCart);
router.patch('/:cartItemId', updateCartItem);
router.delete('/clear', clearCart);
router.delete('/:cartItemId', removeCartItem);

module.exports = router;
