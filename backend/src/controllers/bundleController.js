'use strict';

const Bundle = require('../models/Bundle');
const Item = require('../models/Item');
const { sendSuccess, sendError } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

// ─── Create Bundle ─────────────────────────────────────────────────────────────

async function createBundle(req, res, next) {
  try {
    const {
      title,
      description,
      items, // [{ item: id, quantity }]
      discountPercentage,
      category,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return next(new AppError('A bundle must contain at least one item', 400));
    }

    // Verify all items belong to this owner and are active
    const itemIds = items.map((i) => i.item);
    const ownedItems = await Item.find({
      _id: { $in: itemIds },
      owner: req.user._id,
      isActive: true,
    }).select('_id pricePerDay title');

    if (ownedItems.length !== itemIds.length) {
      return next(
        new AppError(
          'All items in a bundle must belong to you and be active',
          400
        )
      );
    }

    // Calculate original total price (sum of item daily prices)
    const priceMap = Object.fromEntries(
      ownedItems.map((item) => [item._id.toString(), item.pricePerDay])
    );

    let originalTotalPrice = 0;
    for (const entry of items) {
      const qty = entry.quantity || 1;
      originalTotalPrice += (priceMap[entry.item.toString()] || 0) * qty;
    }

    const discount = Math.min(Math.max(Number(discountPercentage) || 0, 0), 50);
    const bundlePrice = Math.round(originalTotalPrice * (1 - discount / 100));

    const bundle = await Bundle.create({
      title,
      description,
      owner: req.user._id,
      items: items.map((i) => ({ item: i.item, quantity: i.quantity || 1 })),
      originalTotalPrice,
      discountPercentage: discount,
      bundlePrice,
      category,
    });

    return sendSuccess(res, 201, 'Bundle created successfully', { bundle });
  } catch (err) {
    next(err);
  }
}

// ─── List Bundles (public) ─────────────────────────────────────────────────────

async function listBundles(req, res, next) {
  try {
    const {
      page = 1,
      limit = DEFAULT_LIMIT,
      owner,
      category,
      sortBy,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { isActive: true };
    if (owner) filter.owner = owner;
    if (category) filter.category = category;

    const sortMap = {
      newest: { createdAt: -1 },
      priceAsc: { bundlePrice: 1 },
      priceDesc: { bundlePrice: -1 },
      rating: { averageRating: -1 },
    };
    const sort = sortMap[sortBy] || { createdAt: -1 };

    const [bundles, total] = await Promise.all([
      Bundle.find(filter)
        .populate('owner', 'firstName lastName averageRating')
        .populate('items.item', 'title images pricePerDay condition')
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Bundle.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Bundles retrieved', { bundles }, {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
}

// ─── Get Bundle By ID (public) ─────────────────────────────────────────────────

async function getBundleById(req, res, next) {
  try {
    const bundle = await Bundle.findById(req.params.id)
      .populate('owner', 'firstName lastName averageRating totalReviews')
      .populate('items.item', 'title images pricePerDay condition description insuranceAvailable insurancePricePerDay');

    if (!bundle || !bundle.isActive) {
      return next(new AppError('Bundle not found', 404));
    }

    return sendSuccess(res, 200, 'Bundle retrieved', { bundle });
  } catch (err) {
    next(err);
  }
}

// ─── Update Bundle ─────────────────────────────────────────────────────────────

async function updateBundle(req, res, next) {
  try {
    const bundle = await Bundle.findById(req.params.id);
    if (!bundle) return next(new AppError('Bundle not found', 404));

    if (bundle.owner.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to update this bundle', 403));
    }

    const {
      title,
      description,
      items,
      discountPercentage,
      category,
      isActive,
    } = req.body;

    if (title !== undefined) bundle.title = title;
    if (description !== undefined) bundle.description = description;
    if (category !== undefined) bundle.category = category;
    if (isActive !== undefined) bundle.isActive = isActive;

    if (items && Array.isArray(items) && items.length > 0) {
      const itemIds = items.map((i) => i.item);
      const ownedItems = await Item.find({
        _id: { $in: itemIds },
        owner: req.user._id,
        isActive: true,
      }).select('_id pricePerDay');

      if (ownedItems.length !== itemIds.length) {
        return next(new AppError('All items in a bundle must belong to you and be active', 400));
      }

      const priceMap = Object.fromEntries(
        ownedItems.map((item) => [item._id.toString(), item.pricePerDay])
      );

      let originalTotalPrice = 0;
      for (const entry of items) {
        const qty = entry.quantity || 1;
        originalTotalPrice += (priceMap[entry.item.toString()] || 0) * qty;
      }

      const discount = Math.min(
        Math.max(Number(discountPercentage !== undefined ? discountPercentage : bundle.discountPercentage) || 0, 0),
        50
      );
      bundle.items = items.map((i) => ({ item: i.item, quantity: i.quantity || 1 }));
      bundle.originalTotalPrice = originalTotalPrice;
      bundle.discountPercentage = discount;
      bundle.bundlePrice = Math.round(originalTotalPrice * (1 - discount / 100));
    } else if (discountPercentage !== undefined) {
      const discount = Math.min(Math.max(Number(discountPercentage) || 0, 0), 50);
      bundle.discountPercentage = discount;
      bundle.bundlePrice = Math.round(bundle.originalTotalPrice * (1 - discount / 100));
    }

    await bundle.save();
    return sendSuccess(res, 200, 'Bundle updated successfully', { bundle });
  } catch (err) {
    next(err);
  }
}

// ─── Delete Bundle ─────────────────────────────────────────────────────────────

async function deleteBundle(req, res, next) {
  try {
    const bundle = await Bundle.findById(req.params.id);
    if (!bundle) return next(new AppError('Bundle not found', 404));

    if (bundle.owner.toString() !== req.user._id.toString()) {
      return next(new AppError('You are not authorized to delete this bundle', 403));
    }

    bundle.isActive = false;
    await bundle.save();

    return sendSuccess(res, 200, 'Bundle deleted successfully', null);
  } catch (err) {
    next(err);
  }
}

// ─── Get Owner's Bundles ───────────────────────────────────────────────────────

async function getMyBundles(req, res, next) {
  try {
    const { page = 1, limit = DEFAULT_LIMIT, includeInactive } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const filter = { owner: req.user._id };
    if (includeInactive !== 'true') filter.isActive = true;

    const [bundles, total] = await Promise.all([
      Bundle.find(filter)
        .populate('items.item', 'title images pricePerDay condition')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Bundle.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Your bundles retrieved', { bundles }, {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createBundle,
  listBundles,
  getBundleById,
  updateBundle,
  deleteBundle,
  getMyBundles,
};
