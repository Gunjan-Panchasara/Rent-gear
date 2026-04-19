import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const getNotifications = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.NOTIFICATIONS}?${params.toString()}`);
  return response.data;
};

export const markNotificationRead = async (notificationId) => {
  const response = await apiService.post(API_ENDPOINTS.MARK_NOTIFICATION_READ(notificationId));
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await apiService.post(API_ENDPOINTS.MARK_ALL_NOTIFICATIONS_READ);
  return response.data;
};
