import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const getItems = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.ITEMS}?${params.toString()}`);
  return response.data;
};

export const getItemById = async (itemId) => {
  const response = await apiService.get(API_ENDPOINTS.ITEM_BY_ID(itemId));
  return response.data;
};

export const createItem = async (itemData) => {
  const response = await apiService.post(API_ENDPOINTS.ITEMS, itemData);
  return response.data;
};

export const updateItem = async (itemId, itemData) => {
  const response = await apiService.put(API_ENDPOINTS.ITEM_UPDATE(itemId), itemData);
  return response.data;
};

export const deleteItem = async (itemId) => {
  const response = await apiService.delete(API_ENDPOINTS.ITEM_DELETE(itemId));
  return response.data;
};

export const uploadItemImages = async (itemId, formData) => {
  const response = await apiService.post(API_ENDPOINTS.ITEM_IMAGES(itemId), formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const removeItemImage = async (itemId, imageId) => {
  const response = await apiService.delete(API_ENDPOINTS.ITEM_IMAGE_DELETE(itemId, imageId));
  return response.data;
};

export const searchItems = async (query = {}) => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.ITEMS_SEARCH}?${params.toString()}`);
  return response.data;
};

export const getItemsByCategory = async (category, filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.ITEMS_BY_CATEGORY(category)}?${params.toString()}`);
  return response.data;
};

export const getOwnerItems = async (ownerId, filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.ITEMS_BY_OWNER(ownerId)}?${params.toString()}`);
  return response.data;
};

export const estimateItemPrice = async (category, condition) => {
  const params = new URLSearchParams();
  params.append('category', category);
  params.append('condition', condition);
  const response = await apiService.get(
    `${API_ENDPOINTS.ITEM_ESTIMATE_PRICE}?${params.toString()}`
  );
  return response.data;
};

export const checkItemAvailability = async (itemId, startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  const response = await apiService.get(`${API_ENDPOINTS.ITEM_AVAILABILITY(itemId)}?${params.toString()}`);
  return response.data;
};

export const markItemUnavailable = async (itemId, isAvailable) => {
  const response = await apiService.post(API_ENDPOINTS.ITEM_MARK_UNAVAILABLE(itemId), { isAvailable });
  return response.data;
};

export const getOwnerDashboardStats = async () => {
  const response = await apiService.get(API_ENDPOINTS.OWNER_DASHBOARD_STATS);
  return response.data;
};

export const getCategories = async () => {
  const response = await apiService.get(API_ENDPOINTS.CATEGORIES);
  return response.data;
};
