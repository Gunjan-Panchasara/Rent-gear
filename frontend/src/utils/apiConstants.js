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
  RESEND_VERIFICATION: `${API_BASE_URL}/auth/resend-verification`,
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

  // Rentals
  RENTALS: `${API_BASE_URL}/rentals`,
  RENTAL_BY_ID: (id) => `${API_BASE_URL}/rentals/${id}`,
  OWNER_RENTALS: `${API_BASE_URL}/rentals/owner/my-rentals`,
  RENTER_RENTALS: `${API_BASE_URL}/rentals/renter/my-rentals`,
  RENTAL_OWNER_ACCEPT: (id) => `${API_BASE_URL}/rentals/${id}/owner-accept`,
  RENTAL_OWNER_REJECT: (id) => `${API_BASE_URL}/rentals/${id}/owner-reject`,
  RENTAL_CANCEL: (id) => `${API_BASE_URL}/rentals/${id}/cancel`,
  RENTAL_ITEM_PICKED_UP: (id) => `${API_BASE_URL}/rentals/${id}/item-picked-up`,
  RENTAL_ITEM_RETURNED: (id) => `${API_BASE_URL}/rentals/${id}/item-returned`,
  RENTAL_REPORT_DAMAGE: (id) => `${API_BASE_URL}/rentals/${id}/report-damage`,
  RENTAL_UPLOAD_PICKUP_PHOTOS: (id) => `${API_BASE_URL}/rentals/${id}/upload-pickup-photos`,
  RENTAL_UPLOAD_RETURN_PHOTOS: (id) => `${API_BASE_URL}/rentals/${id}/upload-return-photos`,
  RENTAL_CANCELLATION_WINDOW: (id) => `${API_BASE_URL}/rentals/${id}/cancellation-window-status`,

  // Payments
  PAYMENT_CREATE_ORDER: `${API_BASE_URL}/payments/create-order`,
  PAYMENT_VERIFY: `${API_BASE_URL}/payments/verify-payment`,
  PAYMENT_BY_RENTAL: (rentalId) => `${API_BASE_URL}/payments/${rentalId}`,
  PAYMENT_CONFIRM: (rentalId) => `${API_BASE_URL}/payments/${rentalId}/confirm-payment`,
  PAYMENT_REFUND: (rentalId) => `${API_BASE_URL}/payments/${rentalId}/refund`,
  PAYMENT_RELEASE_ESCROW: (rentalId) => `${API_BASE_URL}/payments/${rentalId}/release-escrow`,
  PAYMENT_OWNER_PAYOUTS: `${API_BASE_URL}/payments/owner/payouts`,

  // Messages
  CHAT_HISTORY: (rentalId) => `${API_BASE_URL}/messages/rental/${rentalId}`,
  SEND_MESSAGE: (rentalId) => `${API_BASE_URL}/messages/rental/${rentalId}`,
  MARK_MESSAGES_READ: (rentalId) => `${API_BASE_URL}/messages/rental/${rentalId}/mark-read`,

  // Notifications
  NOTIFICATIONS: `${API_BASE_URL}/notifications`,
  MARK_NOTIFICATION_READ: (id) => `${API_BASE_URL}/notifications/${id}/read`,
  MARK_ALL_NOTIFICATIONS_READ: `${API_BASE_URL}/notifications/mark-all-read`,
  NOTIFICATION_UNREAD_COUNT: `${API_BASE_URL}/notifications/unread-count`,
  FCM_TOKEN_REGISTER: `${API_BASE_URL}/notifications/fcm-token`,
  FCM_TOKEN_UNREGISTER: `${API_BASE_URL}/notifications/fcm-token`,

  // Reviews
  REVIEWS: `${API_BASE_URL}/reviews`,
  REVIEW_BY_ID: (id) => `${API_BASE_URL}/reviews/${id}`,
  REVIEWS_BY_RENTAL: (rentalId) => `${API_BASE_URL}/reviews/rental/${rentalId}`,

  // Support
  SUPPORT_TICKETS: `${API_BASE_URL}/support`,
  SUPPORT_TICKET_BY_ID: (id) => `${API_BASE_URL}/support/${id}`,
  SUPPORT_TICKET_MESSAGE: (id) => `${API_BASE_URL}/support/${id}/message`,

  // Cart
  CART: `${API_BASE_URL}/cart`,
  CART_ITEM: (cartItemId) => `${API_BASE_URL}/cart/${cartItemId}`,
  CART_CLEAR: `${API_BASE_URL}/cart/clear`,

  // Bundles
  BUNDLES: `${API_BASE_URL}/bundles`,
  BUNDLE_BY_ID: (id) => `${API_BASE_URL}/bundles/${id}`,
  MY_BUNDLES: `${API_BASE_URL}/bundles/owner/my-bundles`,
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
