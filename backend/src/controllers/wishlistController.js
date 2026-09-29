'use strict';

const User = require('../models/User');
const Item = require('../models/Item');
const { sendSuccess } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');

async function getWishlist(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate('wishlist').lean();
    if (!user) return next(new AppError('User not found', 404));
    return sendSuccess(res, 200, 'Wishlist retrieved', { wishlist: user.wishlist || [] });
  } catch (error) {
    next(error);
  }
}

async function addToWishlist(req, res, next) {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;

    const item = await Item.findById(itemId);
    if (!item) return next(new AppError('Item not found', 404));

    const user = await User.findById(userId);
    if (!user) return next(new AppError('User not found', 404));

    const alreadyWishlisted = user.wishlist.some((id) => String(id) === String(itemId));
    if (alreadyWishlisted) {
      return sendSuccess(res, 200, 'Item already in wishlist', { wishlist: user.wishlist });
    }

    user.wishlist.push(itemId);
    await user.save({ validateModifiedOnly: true });

    await Item.findByIdAndUpdate(itemId, { $inc: { wishlistCount: 1 } });

    return sendSuccess(res, 200, 'Item added to wishlist', { wishlist: user.wishlist });
  } catch (error) {
    next(error);
  }
}

async function removeFromWishlist(req, res, next) {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;

    const user = await User.findById(userId);
    if (!user) return next(new AppError('User not found', 404));

    const wasPresent = user.wishlist.some((id) => String(id) === String(itemId));
    user.wishlist = user.wishlist.filter((id) => String(id) !== String(itemId));
    await user.save({ validateModifiedOnly: true });

    if (wasPresent) {
      await Item.findByIdAndUpdate(itemId, { $inc: { wishlistCount: -1 } });
    }

    return sendSuccess(res, 200, 'Item removed from wishlist', { wishlist: user.wishlist });
  } catch (error) {
    next(error);
  }
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
