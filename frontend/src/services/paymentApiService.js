import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const createPaymentOrder = async (rentalId) => {
  const response = await apiService.post(API_ENDPOINTS.PAYMENT_CREATE_ORDER, { rentalId });
  return response.data;
};

export const verifyPayment = async (paymentData) => {
  const response = await apiService.post(API_ENDPOINTS.PAYMENT_VERIFY, paymentData);
  return response.data;
};

export const getPaymentByRental = async (rentalId) => {
  const response = await apiService.get(API_ENDPOINTS.PAYMENT_BY_RENTAL(rentalId));
  return response.data;
};

export const confirmPayment = async (rentalId) => {
  const response = await apiService.post(API_ENDPOINTS.PAYMENT_CONFIRM(rentalId));
  return response.data;
};

export const refundPayment = async (rentalId, reason) => {
  const response = await apiService.post(API_ENDPOINTS.PAYMENT_REFUND(rentalId), { reason });
  return response.data;
};

export const releaseEscrow = async (rentalId) => {
  const response = await apiService.post(API_ENDPOINTS.PAYMENT_RELEASE_ESCROW(rentalId));
  return response.data;
};

export const getOwnerPayouts = async (page = 1, limit = 10) => {
  const response = await apiService.get(`${API_ENDPOINTS.PAYMENT_OWNER_PAYOUTS}?page=${page}&limit=${limit}`);
  return response.data;
};
