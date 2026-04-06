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

export const LOCAL_STORAGE_KEYS = {
  ACCESS_TOKEN: 'rentgear_access_token',
  USER: 'rentgear_user',
};

export default API_BASE_URL;
