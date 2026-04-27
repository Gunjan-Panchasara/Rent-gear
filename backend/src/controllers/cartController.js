'use strict';

const CartItem = require('../models/CartItem');
const Item = require('../models/Item');
const Bundle = require('../models/Bundle');
const { sendSuccess, sendError } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');

// ─── Get Cart ──────────────────────────────────────────────────────────────────

async function getCart(req, res, next) {
  try {
    const cartItems = await CartItem.find({ user: req.user._id })
      .populate('item', 'title images pricePerDay pricePerWeek pricePerMonth depositAmount insuranceAvailable insurancePricePerDay isAvailable owner condition')
      .populate('bundle', 'title image bundlePrice originalTotalPrice discountPercentage items owner')
      .populate('owner', 'firstName lastName')
      .sort({ createdAt: 1 })
      .lean();

    // Compute totals
    let subtotal = 0;
    for (const ci of cartItems) {
      const days = ci.totalDays || 1;
      if (ci.item) {
        subtotal += (ci.item.pricePerDay || 0) * days;
        if (ci.hasInsurance) subtotal += (ci.item.insurancePricePerDay || 0) * days;
      } else if (ci.bundle) {
        subtotal += (ci.bundle.bundlePrice || 0) * days;
      }
    }

    return sendSuccess(res, 200, 'Cart retrieved', { cartItems, subtotal });
  } catch (err) {
    next(err);
  }
}

// ─── Add to Cart ───────────────────────────────────────────────────────────────

async function addToCart(req, res, next) {
  try {
    const { itemId, bundleId, startDate, endDate, hasInsurance, notes, force } = req.body;

    if (!itemId && !bundleId) {
      return next(new AppError('Either itemId or bundleId is required', 400));
    }
    if (itemId && bundleId) {
      return next(new AppError('Provide either itemId or bundleId, not both', 400));
    }
    if (!startDate || !endDate) {
      return next(new AppError('startDate and endDate are required', 400));
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return next(new AppError('Invalid date format', 400));
    }
    if (end <= start) {
      return next(new AppError('endDate must be after startDate', 400));
    }
    const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

    // Resolve owner
    let ownerId;
    if (itemId) {
      const item = await Item.findOne({ _id: itemId, isActive: true, isAvailable: true });
      if (!item) return next(new AppError('Item not found or unavailable', 404));
      // Prevent owner from adding their own item
      if (item.owner.toString() === req.user._id.toString()) {
        return next(new AppError('You cannot add your own item to the cart', 400));
      }
      ownerId = item.owner;
    } else {
      const bundle = await Bundle.findOne({ _id: bundleId, isActive: true });
      if (!bundle) return next(new AppError('Bundle not found or inactive', 404));
      if (bundle.owner.toString() === req.user._id.toString()) {
        return next(new AppError('You cannot add your own bundle to the cart', 400));
      }
      ownerId = bundle.owner;
    }

    // Enforce single-owner constraint
    const existingItems = await CartItem.find({ user: req.user._id }).lean();
    if (existingItems.length > 0) {
      const currentOwner = existingItems[0].owner.toString();
      if (currentOwner !== ownerId.toString()) {
        if (!force) {
          // Return a structured conflict error so the frontend can handle it
          return res.status(409).json({
            success: false,
            code: 'OWNER_CONFLICT',
            message:
              'Your cart already contains items from a different owner. Clear the cart to add this item.',
            timestamp: new Date().toISOString(),
          });
        }
        // force=true → clear the cart first
        await CartItem.deleteMany({ user: req.user._id });
      }
    }

    const cartEntry = await CartItem.create({
      user: req.user._id,
      item: itemId || undefined,
      bundle: bundleId || undefined,
      owner: ownerId,
      startDate: start,
      endDate: end,
      totalDays,
      hasInsurance: Boolean(hasInsurance),
      notes,
    });

    const populated = await CartItem.findById(cartEntry._id)
      .populate('item', 'title images pricePerDay depositAmount insuranceAvailable insurancePricePerDay')
      .populate('bundle', 'title image bundlePrice discountPercentage')
      .populate('owner', 'firstName lastName')
      .lean();

    return sendSuccess(res, 201, 'Item added to cart', { cartItem: populated });
  } catch (err) {
    next(err);
  }
}

// ─── Update Cart Item ──────────────────────────────────────────────────────────

async function updateCartItem(req, res, next) {
  try {
    const cartItem = await CartItem.findOne({
      _id: req.params.cartItemId,
      user: req.user._id,
    });

    if (!cartItem) return next(new AppError('Cart item not found', 404));

    const { startDate, endDate, hasInsurance, notes } = req.body;

    if (startDate) cartItem.startDate = new Date(startDate);
    if (endDate) cartItem.endDate = new Date(endDate);
    if (cartItem.endDate <= cartItem.startDate) {
      return next(new AppError('endDate must be after startDate', 400));
    }
    cartItem.totalDays = Math.ceil(
      (cartItem.endDate - cartItem.startDate) / (1000 * 60 * 60 * 24)
    );
    if (hasInsurance !== undefined) cartItem.hasInsurance = Boolean(hasInsurance);
    if (notes !== undefined) cartItem.notes = notes;

    await cartItem.save();

    const populated = await CartItem.findById(cartItem._id)
      .populate('item', 'title images pricePerDay depositAmount insuranceAvailable insurancePricePerDay')
      .populate('bundle', 'title image bundlePrice discountPercentage')
      .populate('owner', 'firstName lastName')
      .lean();

    return sendSuccess(res, 200, 'Cart item updated', { cartItem: populated });
  } catch (err) {
    next(err);
  }
}

// ─── Remove Cart Item ──────────────────────────────────────────────────────────

async function removeCartItem(req, res, next) {
  try {
    const deleted = await CartItem.findOneAndDelete({
      _id: req.params.cartItemId,
      user: req.user._id,
    });

    if (!deleted) return next(new AppError('Cart item not found', 404));

    return sendSuccess(res, 200, 'Item removed from cart', null);
  } catch (err) {
    next(err);
  }
}

// ─── Clear Cart ────────────────────────────────────────────────────────────────

async function clearCart(req, res, next) {
  try {
    await CartItem.deleteMany({ user: req.user._id });
    return sendSuccess(res, 200, 'Cart cleared', null);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
