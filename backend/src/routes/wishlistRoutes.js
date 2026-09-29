'use strict';

const express = require('express');
const router = express.Router();
const { authenticateUser } = require('../middleware/authMiddleware');
const { getWishlist, addToWishlist, removeFromWishlist } = require('../controllers/wishlistController');

router.use(authenticateUser);

router.get('/', getWishlist);
router.post('/:itemId', addToWishlist);
router.delete('/:itemId', removeFromWishlist);

module.exports = router;
