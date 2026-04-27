import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const getCart = async () => {
  const response = await apiService.get(API_ENDPOINTS.CART);
  return response.data;
};

export const addToCart = async (payload) => {
  const response = await apiService.post(API_ENDPOINTS.CART, payload);
  return response.data;
};

export const updateCartItem = async (cartItemId, payload) => {
  const response = await apiService.patch(API_ENDPOINTS.CART_ITEM(cartItemId), payload);
  return response.data;
};

export const removeCartItem = async (cartItemId) => {
  const response = await apiService.delete(API_ENDPOINTS.CART_ITEM(cartItemId));
  return response.data;
};

export const clearCart = async () => {
  const response = await apiService.delete(API_ENDPOINTS.CART_CLEAR);
  return response.data;
};
