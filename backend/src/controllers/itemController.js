'use strict';

const mongoose = require('mongoose');
const Item = require('../models/Item');
const { ITEM_CATEGORIES } = require('../models/Item');
const { sendSuccess, sendError } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../middleware/imageUploadMiddleware');
const logger = require('../config/logger');

const DEFAULT_PAGE_LIMIT = 12;
const MAX_PAGE_LIMIT = 50;
const PLATFORM_COMMISSION_RATE = 0.10;

/**
 * Escape a string so it can be safely used inside new RegExp().
 * Prevents regex injection from user-supplied input.
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ─── Price Estimation ─────────────────────────────────────────────────────────

const CATEGORY_BASE_PRICES = {
  Cars: 1500,
  Bikes: 300,
  Motorcycles_Scooters: 500,
  Cameras_Lenses: 800,
  Computers_Laptops: 600,
  Mobile_Phones: 200,
  TVs_Video_Audio: 400,
  Sports_Equipment: 200,
  Musical_Instruments: 350,
  Sofa_Dining: 250,
  Beds_Wardrobes: 300,
  Books: 30,
  default: 200,
};

const CONDITION_MULTIPLIERS = {
  new: 1.0,
  like_new: 0.85,
  good: 0.70,
  fair: 0.55,
  poor: 0.40,
};

function estimateDailyPrice(category, condition) {
  const basePrice = CATEGORY_BASE_PRICES[category] || CATEGORY_BASE_PRICES.default;
  const multiplier = CONDITION_MULTIPLIERS[condition] || 0.7;
  return Math.round(basePrice * multiplier);
}

// ─── Helper: build item filter from query params ───────────────────────────────

function buildItemFilter(queryParams) {
  const filter = { isActive: true, isAvailable: true };

  if (queryParams.category) filter.category = Array.isArray(queryParams.category) ? queryParams.category[0] : queryParams.category;
  if (queryParams.condition) filter.condition = Array.isArray(queryParams.condition) ? queryParams.condition[0] : queryParams.condition;
  if (queryParams.city) filter['location.city'] = new RegExp(escapeRegExp(String(queryParams.city).slice(0, 100)), 'i');
  if (queryParams.insuranceAvailable === 'true') filter.insuranceAvailable = true;

  if (queryParams.minPrice || queryParams.maxPrice) {
    filter.pricePerDay = {};
    if (queryParams.minPrice) filter.pricePerDay.$gte = Number(queryParams.minPrice);
    if (queryParams.maxPrice) filter.pricePerDay.$lte = Number(queryParams.maxPrice);
  }

  if (queryParams.search) {
    filter.$text = { $search: queryParams.search };
  }

  return filter;
}

// ─── Helper: build sort from query params ────────────────────────────────────

function buildItemSort(sortBy) {
  const sortMap = {
    newest: { createdAt: -1 },
    priceAsc: { pricePerDay: 1 },
    priceDesc: { pricePerDay: -1 },
    rating: { averageRating: -1 },
    popular: { viewCount: -1 },
  };
  return sortMap[sortBy] || { createdAt: -1 };
}

// ─── Controller functions ─────────────────────────────────────────────────────

async function createItem(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      condition,
      pricePerDay,
      pricePerWeek,
      pricePerMonth,
      depositAmount,
      minimumRentalDays,
      maximumRentalDays,
      location,
      tags,
      specifications,
      insuranceAvailable,
      insurancePricePerDay,
    } = req.body;

    const itemData = {
      owner: req.user._id,
      title,
      description,
      category,
      condition,
      pricePerDay: Number(pricePerDay),
      depositAmount: depositAmount ? Number(depositAmount) : 0,
      minimumRentalDays: minimumRentalDays ? Number(minimumRentalDays) : 1,
      maximumRentalDays: maximumRentalDays ? Number(maximumRentalDays) : 365,
      insuranceAvailable: insuranceAvailable === true || insuranceAvailable === 'true',
    };

    if (pricePerWeek) itemData.pricePerWeek = Number(pricePerWeek);
    if (pricePerMonth) itemData.pricePerMonth = Number(pricePerMonth);
    if (insurancePricePerDay) itemData.insurancePricePerDay = Number(insurancePricePerDay);
    if (location) itemData.location = typeof location === 'string' ? JSON.parse(location) : location;
    if (tags) itemData.tags = Array.isArray(tags) ? tags : JSON.parse(tags);

    if (specifications) {
      const specObj = typeof specifications === 'string' ? JSON.parse(specifications) : specifications;
      itemData.specifications = new Map(Object.entries(specObj));
    }

    const newItem = new Item(itemData);
    await newItem.save();

    logger.info(`Item created: ${newItem._id} by owner: ${req.user._id}`);

    return sendSuccess(res, 201, 'Item listing created successfully', { item: newItem });
  } catch (error) {
    next(error);
  }
}

async function listItems(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(MAX_PAGE_LIMIT, parseInt(req.query.limit, 10) || DEFAULT_PAGE_LIMIT);
    const skip = (page - 1) * limit;

    const filter = buildItemFilter(req.query);
    const sort = buildItemSort(req.query.sortBy);

    const [items, totalCount] = await Promise.all([
      Item.find(filter).populate('owner', 'firstName lastName profilePicture averageRatingAsOwner verificationLevel').sort(sort).skip(skip).limit(limit).lean(),
      Item.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    return sendSuccess(res, 200, 'Items retrieved successfully', { items }, {
      page,
      limit,
      totalCount,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (error) {
    next(error);
  }
}

async function getItemById(req, res, next) {
  try {
    const { id } = req.params;
    const item = await Item.findOne({ _id: id, isActive: true })
      .populate('owner', 'firstName lastName profilePicture averageRatingAsOwner verificationLevel trustScore responseTimeMinutes totalRentalsAsOwner')
      .lean();

    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    // Increment view count (fire-and-forget — don't block response)
    Item.findByIdAndUpdate(id, { $inc: { viewCount: 1 } }).exec().catch(() => {});

    return sendSuccess(res, 200, 'Item retrieved successfully', { item });
  } catch (error) {
    next(error);
  }
}

async function updateItem(req, res, next) {
  try {
    const { id } = req.params;

    const item = await Item.findById(id);
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    if (String(item.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to update this item', 403));
    }

    const allowedFields = [
      'title', 'description', 'category', 'condition', 'pricePerDay', 'pricePerWeek',
      'pricePerMonth', 'depositAmount', 'minimumRentalDays', 'maximumRentalDays', 'location',
      'tags', 'specifications', 'insuranceAvailable', 'insurancePricePerDay', 'isAvailable', 'isActive',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'specifications') {
          const specObj = typeof req.body[field] === 'string' ? JSON.parse(req.body[field]) : req.body[field];
          item.specifications = new Map(Object.entries(specObj));
        } else if (field === 'location' && typeof req.body[field] === 'string') {
          item.location = JSON.parse(req.body[field]);
        } else if (field === 'tags' && typeof req.body[field] === 'string') {
          item.tags = JSON.parse(req.body[field]);
        } else {
          item[field] = req.body[field];
        }
      }
    }

    await item.save();

    logger.info(`Item updated: ${id} by user: ${req.user._id}`);
    return sendSuccess(res, 200, 'Item updated successfully', { item });
  } catch (error) {
    next(error);
  }
}

async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;

    const item = await Item.findById(id);
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    if (String(item.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to delete this item', 403));
    }

    // Soft delete: mark as inactive (preserve record for rental history)
    item.isActive = false;
    item.isAvailable = false;
    await item.save();

    logger.info(`Item soft-deleted: ${id} by user: ${req.user._id}`);
    return sendSuccess(res, 200, 'Item deleted successfully', null);
  } catch (error) {
    next(error);
  }
}

async function getOwnerItems(req, res, next) {
  try {
    const { ownerId } = req.params;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(MAX_PAGE_LIMIT, parseInt(req.query.limit, 10) || DEFAULT_PAGE_LIMIT);
    const skip = (page - 1) * limit;

    // Include inactive items for the owner's own dashboard view
    const isOwnerSelf = String(req.user?._id) === String(ownerId);
    const filter = { owner: ownerId };
    if (!isOwnerSelf) filter.isActive = true;

    const [items, totalCount] = await Promise.all([
      Item.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Item.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limit);
    return sendSuccess(res, 200, 'Owner items retrieved successfully', { items }, {
      page, limit, totalCount, totalPages,
    });
  } catch (error) {
    next(error);
  }
}

async function searchItems(req, res, next) {
  try {
    const { q, category, city, page: pageParam, limit: limitParam } = req.query;
    const page = Math.max(1, parseInt(pageParam, 10) || 1);
    const limit = Math.min(MAX_PAGE_LIMIT, parseInt(limitParam, 10) || DEFAULT_PAGE_LIMIT);
    const skip = (page - 1) * limit;

    const filter = { isActive: true, isAvailable: true };

    if (q) {
      const safeQ = escapeRegExp(String(q).slice(0, 200));
      filter.$or = [
        { title: new RegExp(safeQ, 'i') },
        { description: new RegExp(safeQ, 'i') },
        { tags: new RegExp(safeQ, 'i') },
      ];
    }

    if (category) filter.category = Array.isArray(category) ? category[0] : category;
    if (city) filter['location.city'] = new RegExp(escapeRegExp(String(city).slice(0, 100)), 'i');

    const [items, totalCount] = await Promise.all([
      Item.find(filter)
        .populate('owner', 'firstName lastName profilePicture verificationLevel')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Item.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limit);
    return sendSuccess(res, 200, 'Search results retrieved successfully', { items }, {
      page, limit, totalCount, totalPages,
    });
  } catch (error) {
    next(error);
  }
}

async function getItemsByCategory(req, res, next) {
  try {
    const { category } = req.params;

    if (!ITEM_CATEGORIES.includes(category)) {
      return next(new AppError('Invalid category', 400));
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(MAX_PAGE_LIMIT, parseInt(req.query.limit, 10) || DEFAULT_PAGE_LIMIT);
    const skip = (page - 1) * limit;
    const sort = buildItemSort(req.query.sortBy);

    const filter = { category, isActive: true, isAvailable: true };

    const [items, totalCount] = await Promise.all([
      Item.find(filter)
        .populate('owner', 'firstName lastName profilePicture verificationLevel')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Item.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limit);
    return sendSuccess(res, 200, `Items in category '${category}' retrieved successfully`, { items }, {
      page, limit, totalCount, totalPages,
    });
  } catch (error) {
    next(error);
  }
}

async function uploadItemImages(req, res, next) {
  try {
    const { id } = req.params;

    const item = await Item.findById(id);
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    if (String(item.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to upload images for this item', 403));
    }

    if (!req.files || req.files.length === 0) {
      return next(new AppError('No images provided', 400));
    }

    const MAX_TOTAL_IMAGES = 10;
    const currentImageCount = item.images.length;
    const newImageCount = req.files.length;

    if (currentImageCount + newImageCount > MAX_TOTAL_IMAGES) {
      return next(new AppError(`Cannot upload more than ${MAX_TOTAL_IMAGES} images per item`, 400));
    }

    const uploadPromises = req.files.map((file) =>
      uploadBufferToCloudinary(file.buffer, 'rent-gear/items')
    );

    const uploadResults = await Promise.all(uploadPromises);

    const newImages = uploadResults.map((result, index) => ({
      url: result.secure_url,
      publicId: result.public_id,
      isMain: currentImageCount === 0 && index === 0,
    }));

    item.images.push(...newImages);
    await item.save();

    logger.info(`${newImages.length} image(s) uploaded for item: ${id}`);
    return sendSuccess(res, 200, 'Images uploaded successfully', { images: item.images });
  } catch (error) {
    next(error);
  }
}

async function removeItemImage(req, res, next) {
  try {
    const { id, imageId } = req.params;

    const item = await Item.findById(id);
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    if (String(item.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to remove images from this item', 403));
    }

    // imageId here is the publicId stored in the image sub-document
    const imageIndex = item.images.findIndex((img) => img.publicId === imageId);
    if (imageIndex === -1) {
      return next(new AppError('Image not found', 404));
    }

    const removedImage = item.images[imageIndex];
    item.images.splice(imageIndex, 1);

    // If the removed image was main, make the first remaining image the main
    if (removedImage.isMain && item.images.length > 0) {
      item.images[0].isMain = true;
    }

    await item.save();

    // Delete from Cloudinary (fire-and-forget for speed)
    if (removedImage.publicId) {
      deleteFromCloudinary(removedImage.publicId).catch((err) => {
        logger.error(`Failed to delete image from Cloudinary: ${removedImage.publicId}`, err);
      });
    }

    logger.info(`Image removed from item: ${id}`);
    return sendSuccess(res, 200, 'Image removed successfully', { images: item.images });
  } catch (error) {
    next(error);
  }
}

async function estimatePrice(req, res, next) {
  try {
    const { category, condition } = req.query;

    if (!category || !ITEM_CATEGORIES.includes(category)) {
      return next(new AppError('Valid category is required', 400));
    }

    if (!condition || !['new', 'like_new', 'good', 'fair', 'poor'].includes(condition)) {
      return next(new AppError('Valid condition is required', 400));
    }

    const suggestedPricePerDay = estimateDailyPrice(category, condition);
    const suggestedPricePerWeek = Math.round(suggestedPricePerDay * 6);
    const suggestedPricePerMonth = Math.round(suggestedPricePerDay * 22);
    const platformCommission = Math.round(suggestedPricePerDay * PLATFORM_COMMISSION_RATE);

    return sendSuccess(res, 200, 'Price estimate generated', {
      suggestedPricePerDay,
      suggestedPricePerWeek,
      suggestedPricePerMonth,
      platformCommission,
      note: 'These are market estimates. You can set your own price.',
    });
  } catch (error) {
    next(error);
  }
}

async function checkAvailability(req, res, next) {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    const item = await Item.findOne({ _id: id, isActive: true }).lean();
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    const available = item.isAvailable;
    const responseData = {
      itemId: id,
      isAvailable: available,
      pricePerDay: item.pricePerDay,
    };

    if (available && startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && end > start) {
        const rentalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
        responseData.estimatedTotal = rentalDays * item.pricePerDay;
        responseData.rentalDays = rentalDays;

        if (rentalDays >= 30 && item.pricePerMonth) {
          const fullMonths = Math.floor(rentalDays / 30);
          const remainingDays = rentalDays % 30;
          responseData.estimatedTotal = fullMonths * item.pricePerMonth + remainingDays * item.pricePerDay;
        } else if (rentalDays >= 7 && item.pricePerWeek) {
          const fullWeeks = Math.floor(rentalDays / 7);
          const remainingDays = rentalDays % 7;
          responseData.estimatedTotal = fullWeeks * item.pricePerWeek + remainingDays * item.pricePerDay;
        }
      }
    }

    return sendSuccess(res, 200, 'Availability checked successfully', responseData);
  } catch (error) {
    next(error);
  }
}

async function markUnavailable(req, res, next) {
  try {
    const { id } = req.params;
    const rawAvailable = req.body.isAvailable;
    const isAvailable = rawAvailable === true || rawAvailable === 'true';

    const item = await Item.findById(id);
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    if (String(item.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to update this item\'s availability', 403));
    }

    item.isAvailable = isAvailable;
    await item.save();

    logger.info(`Item availability set to ${item.isAvailable} for item: ${id}`);
    return sendSuccess(res, 200, `Item marked as ${item.isAvailable ? 'available' : 'unavailable'}`, {
      itemId: id,
      isAvailable: item.isAvailable,
    });
  } catch (error) {
    next(error);
  }
}

async function getOwnerDashboardStats(req, res, next) {
  try {
    const ownerId = new mongoose.Types.ObjectId(req.user._id);

    const [totalListings, activeListings, totalViews] = await Promise.all([
      Item.countDocuments({ owner: ownerId }),
      Item.countDocuments({ owner: ownerId, isActive: true, isAvailable: true }),
      Item.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: null, totalViews: { $sum: '$viewCount' }, totalRentals: { $sum: '$totalRentals' } } },
      ]),
    ]);

    const stats = totalViews[0] || { totalViews: 0, totalRentals: 0 };

    return sendSuccess(res, 200, 'Dashboard statistics retrieved', {
      totalListings,
      activeListings,
      totalViews: stats.totalViews,
      totalRentals: stats.totalRentals,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createItem,
  listItems,
  getItemById,
  updateItem,
  deleteItem,
  getOwnerItems,
  searchItems,
  getItemsByCategory,
  uploadItemImages,
  removeItemImage,
  estimatePrice,
  checkAvailability,
  markUnavailable,
  getOwnerDashboardStats,
};
