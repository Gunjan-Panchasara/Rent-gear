import axios from 'axios';
import { API_ENDPOINTS, LOCAL_STORAGE_KEYS } from '../utils/apiConstants';

const PUBLIC_PATHS = ['/', '/items', '/bundles', '/about-us', '/how-it-works', '/terms', '/privacy-policy', '/cookie-policy', '/refund-policy'];

function isPublicPath(pathname) {
  if (pathname.startsWith('/auth/')) return true;
  if (pathname.startsWith('/items/')) return true;
  if (pathname.startsWith('/bundles/')) return true;
  if (pathname.startsWith('/items/category/')) return true;
  return PUBLIC_PATHS.includes(pathname);
}

const apiService = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach access token
apiService.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle token expiry and refresh
let isRefreshingToken = false;
let failedRequestQueue = [];

function clearSession() {
  localStorage.removeItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(LOCAL_STORAGE_KEYS.USER);
  window.dispatchEvent(new CustomEvent('auth:expired'));
}

apiService.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const requestUrl = originalRequest?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/forgot-password') ||
      requestUrl.includes('/auth/reset-password') ||
      requestUrl.includes('/auth/verify-email') ||
      requestUrl.includes('/auth/refresh-token');

    if (
      error.response?.status === 401 &&
      !originalRequest._retryAttempted &&
      !isAuthEndpoint
    ) {
      // If there's no token at all, don't attempt refresh
      const existingToken = localStorage.getItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
      if (!existingToken) {
        return Promise.reject(error);
      }

      if (isRefreshingToken) {
        return new Promise((resolve, reject) => {
          failedRequestQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiService(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retryAttempted = true;
      isRefreshingToken = true;

      try {
        const refreshResponse = await axios.post(
          API_ENDPOINTS.REFRESH_TOKEN,
          {},
          { withCredentials: true }
        );
        const newAccessToken = refreshResponse.data.data.accessToken;
        localStorage.setItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN, newAccessToken);
        failedRequestQueue.forEach(({ resolve }) => resolve(newAccessToken));
        failedRequestQueue = [];
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiService(originalRequest);
      } catch (refreshError) {
        failedRequestQueue.forEach(({ reject }) => reject(refreshError));
        failedRequestQueue = [];
        clearSession();

        const currentPath = window.location.pathname;
        if (!isPublicPath(currentPath)) {
          window.location.href = `/auth/login?redirect=${encodeURIComponent(currentPath)}`;
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshingToken = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiService;
