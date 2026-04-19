import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const createRental = async (rentalData) => {
  const response = await apiService.post(API_ENDPOINTS.RENTALS, rentalData);
  return response.data;
};

export const getRentalById = async (rentalId) => {
  const response = await apiService.get(API_ENDPOINTS.RENTAL_BY_ID(rentalId));
  return response.data;
};

export const listRentals = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.RENTALS}?${params.toString()}`);
  return response.data;
};

export const getOwnerRentals = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.OWNER_RENTALS}?${params.toString()}`);
  return response.data;
};

export const getRenterRentals = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.RENTER_RENTALS}?${params.toString()}`);
  return response.data;
};

export const ownerAcceptRental = async (rentalId, data = {}) => {
  const response = await apiService.post(API_ENDPOINTS.RENTAL_OWNER_ACCEPT(rentalId), data);
  return response.data;
};

export const ownerRejectRental = async (rentalId, reason) => {
  const response = await apiService.post(API_ENDPOINTS.RENTAL_OWNER_REJECT(rentalId), { reason });
  return response.data;
};

export const cancelRental = async (rentalId, reason) => {
  const response = await apiService.post(API_ENDPOINTS.RENTAL_CANCEL(rentalId), { reason });
  return response.data;
};

export const markItemPickedUp = async (rentalId) => {
  const response = await apiService.post(API_ENDPOINTS.RENTAL_ITEM_PICKED_UP(rentalId));
  return response.data;
};

export const markItemReturned = async (rentalId, data = {}) => {
  const response = await apiService.post(API_ENDPOINTS.RENTAL_ITEM_RETURNED(rentalId), data);
  return response.data;
};

export const reportDamage = async (rentalId, data) => {
  const response = await apiService.post(API_ENDPOINTS.RENTAL_REPORT_DAMAGE(rentalId), data);
  return response.data;
};
