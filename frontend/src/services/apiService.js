import axios from 'axios';
import { API_ENDPOINTS, LOCAL_STORAGE_KEYS } from '../utils/apiConstants';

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

apiService.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retryAttempted) {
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
        localStorage.removeItem(LOCAL_STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(LOCAL_STORAGE_KEYS.USER);
        window.location.href = '/auth/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshingToken = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiService;
