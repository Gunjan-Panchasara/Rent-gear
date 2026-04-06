const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

export const API_ENDPOINTS = {
  // Authentication
  REGISTER: `${API_BASE_URL}/auth/register`,
  LOGIN: `${API_BASE_URL}/auth/login`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,
  REFRESH_TOKEN: `${API_BASE_URL}/auth/refresh-token`,
  VERIFY_EMAIL: (token) => `${API_BASE_URL}/auth/verify-email/${token}`,
  SEND_PHONE_OTP: `${API_BASE_URL}/auth/send-phone-otp`,
  VERIFY_PHONE_OTP: `${API_BASE_URL}/auth/verify-phone-otp`,
  FORGOT_PASSWORD: `${API_BASE_URL}/auth/forgot-password`,
  RESET_PASSWORD: (token) => `${API_BASE_URL}/auth/reset-password/${token}`,
  PROFILE: `${API_BASE_URL}/auth/profile`,
  CHANGE_PASSWORD: `${API_BASE_URL}/auth/change-password`,
  HEALTH: `${API_BASE_URL}/health`,

  // Items
  ITEMS: `${API_BASE_URL}/items`,
  ITEM_BY_ID: (id) => `${API_BASE_URL}/items/${id}`,
  ITEM_UPDATE: (id) => `${API_BASE_URL}/items/${id}`,
  ITEM_DELETE: (id) => `${API_BASE_URL}/items/${id}`,
  ITEM_IMAGES: (id) => `${API_BASE_URL}/items/${id}/images`,
  ITEM_IMAGE_DELETE: (id, imageId) => `${API_BASE_URL}/items/${id}/images/${imageId}`,
  ITEM_AVAILABILITY: (id) => `${API_BASE_URL}/items/${id}/availability`,
  ITEM_MARK_UNAVAILABLE: (id) => `${API_BASE_URL}/items/${id}/mark-unavailable`,
  ITEMS_SEARCH: `${API_BASE_URL}/items/search`,
  ITEMS_BY_CATEGORY: (category) => `${API_BASE_URL}/items/category/${category}`,
  ITEMS_BY_OWNER: (ownerId) => `${API_BASE_URL}/items/owner/${ownerId}`,
  ITEM_ESTIMATE_PRICE: `${API_BASE_URL}/items/estimate-price`,
  OWNER_DASHBOARD_STATS: `${API_BASE_URL}/items/owner/dashboard-stats`,

  // Categories
  CATEGORIES: `${API_BASE_URL}/categories`,
};

export const ITEM_CATEGORIES = [
  { label: 'Cars', value: 'Cars', icon: '🚗' },
  { label: 'Bikes', value: 'Bikes', icon: '🚲' },
  { label: 'Motorcycles & Scooters', value: 'Motorcycles_Scooters', icon: '🛵' },
  { label: 'Properties', value: 'For_Rent_Houses_Apartments', icon: '🏠' },
  { label: 'Electronics', value: 'Computers_Laptops', icon: '💻' },
  { label: 'Cameras', value: 'Cameras_Lenses', icon: '📷' },
  { label: 'Mobile Phones', value: 'Mobile_Phones', icon: '📱' },
  { label: 'Furniture', value: 'Sofa_Dining', icon: '🛋️' },
  { label: 'Sports Equipment', value: 'Sports_Equipment', icon: '⚽' },
  { label: 'Musical Instruments', value: 'Musical_Instruments', icon: '🎸' },
  { label: 'Books', value: 'Books', icon: '📚' },
  { label: 'Fashion', value: 'Men_Fashion', icon: '👔' },
];

export const ITEM_CONDITIONS = [
  { label: 'New', value: 'new' },
  { label: 'Like New', value: 'like_new' },
  { label: 'Good', value: 'good' },
  { label: 'Fair', value: 'fair' },
  { label: 'Poor', value: 'poor' },
];

export const SORT_OPTIONS = [
  { label: 'Newest First', value: 'newest' },
  { label: 'Price: Low to High', value: 'priceAsc' },
  { label: 'Price: High to Low', value: 'priceDesc' },
  { label: 'Highest Rated', value: 'rating' },
  { label: 'Most Popular', value: 'popular' },
];

export const LOCAL_STORAGE_KEYS = {
  ACCESS_TOKEN: 'rentgear_access_token',
  USER: 'rentgear_user',
};

export default API_BASE_URL;
