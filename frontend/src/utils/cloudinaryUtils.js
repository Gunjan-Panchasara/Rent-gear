/**
 * Build an optimized Cloudinary URL by injecting transformation params.
 * Works on any existing Cloudinary URL — no SDK needed on the frontend.
 *
 * @param {string} url      - Original Cloudinary URL
 * @param {object} opts
 * @param {number} opts.width
 * @param {number} [opts.height]
 * @param {'fill'|'limit'|'crop'} [opts.crop='limit']
 * @param {'auto:good'|'auto:eco'|number} [opts.quality='auto:good']
 * @param {'auto'|'webp'|'jpg'} [opts.format='auto']
 */
export function cloudinaryUrl(url, { width, height, crop = 'limit', quality = 'auto:good', format = 'auto' } = {}) {
  if (!url || !url.includes('cloudinary.com')) return url;

  const parts = [];
  if (width) parts.push(`w_${width}`);
  if (height) parts.push(`h_${height}`);
  if (crop) parts.push(`c_${crop}`);
  parts.push(`q_${quality}`);
  parts.push(`f_${format}`);
  parts.push('dpr_auto');

  const transform = parts.join(',');

  // Insert transform string before /upload/ segment
  return url.replace('/upload/', `/upload/${transform}/`);
}

/**
 * Returns a tiny blurred placeholder URL (width=20, quality=30).
 */
export function cloudinaryPlaceholder(url) {
  return cloudinaryUrl(url, { width: 20, quality: 30, format: 'auto' });
}
