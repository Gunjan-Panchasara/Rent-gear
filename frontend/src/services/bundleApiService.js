import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const getBundles = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.BUNDLES}?${params.toString()}`);
  return response.data;
};

export const getBundleById = async (id) => {
  const response = await apiService.get(API_ENDPOINTS.BUNDLE_BY_ID(id));
  return response.data;
};

export const createBundle = async (data) => {
  const response = await apiService.post(API_ENDPOINTS.BUNDLES, data);
  return response.data;
};

export const updateBundle = async (id, data) => {
  const response = await apiService.put(API_ENDPOINTS.BUNDLE_BY_ID(id), data);
  return response.data;
};

export const deleteBundle = async (id) => {
  const response = await apiService.delete(API_ENDPOINTS.BUNDLE_BY_ID(id));
  return response.data;
};

export const getMyBundles = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.MY_BUNDLES}?${params.toString()}`);
  return response.data;
};
