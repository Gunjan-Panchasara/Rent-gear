'use strict';

const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { AppError } = require('./errorMiddleware');

const MAX_IMAGE_COUNT = 10;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Use memory storage — we stream the buffer directly to Cloudinary
const storage = multer.memoryStorage();

function fileFilter(req, file, callback) {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    callback(null, true);
  } else {
    callback(new AppError('Only JPEG, PNG and WebP images are allowed', 400), false);
  }
}

const upload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
  fileFilter,
});

/**
 * Upload a single buffer to Cloudinary and return the result.
 */
async function uploadBufferToCloudinary(buffer, folder = 'rent-gear/items') {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        // Serve modern formats (WebP/AVIF) automatically based on browser support
        format: 'auto',
        // Compress intelligently without visible quality loss
        quality: 'auto:good',
        // Strip EXIF/metadata to reduce file size
        flags: 'strip_profile',
        transformation: [{ width: 1200, height: 900, crop: 'limit' }],
        // Pre-generate common sizes so they're served from CDN cache instantly
        eager: [
          { width: 400, height: 300, crop: 'fill', gravity: 'auto', quality: 'auto:good', format: 'auto' },
          { width: 800, height: 600, crop: 'limit', quality: 'auto:good', format: 'auto' },
        ],
        eager_async: true,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    uploadStream.end(buffer);
  });
}

/**
 * Delete an image from Cloudinary by its public ID.
 */
async function deleteFromCloudinary(publicId) {
  return cloudinary.uploader.destroy(publicId);
}

const uploadItemImages = upload.array('images', MAX_IMAGE_COUNT);

module.exports = { uploadItemImages, uploadBufferToCloudinary, deleteFromCloudinary };
