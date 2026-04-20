import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const createReview = async (reviewData) => {
  const response = await apiService.post(API_ENDPOINTS.REVIEWS, reviewData);
  return response.data;
};

export const getReviews = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.REVIEWS}?${params.toString()}`);
  return response.data;
};

export const getReviewsByRental = async (rentalId) => {
  const response = await apiService.get(API_ENDPOINTS.REVIEWS_BY_RENTAL(rentalId));
  return response.data;
};

export const getReviewById = async (id) => {
  const response = await apiService.get(API_ENDPOINTS.REVIEW_BY_ID(id));
  return response.data;
};
