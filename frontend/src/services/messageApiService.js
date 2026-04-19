import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const getChatHistory = async (rentalId, page = 1, limit = 50) => {
  const response = await apiService.get(
    `${API_ENDPOINTS.CHAT_HISTORY(rentalId)}?page=${page}&limit=${limit}`
  );
  return response.data;
};

export const sendMessage = async (rentalId, content) => {
  const response = await apiService.post(API_ENDPOINTS.SEND_MESSAGE(rentalId), { content });
  return response.data;
};

export const markMessagesRead = async (rentalId) => {
  const response = await apiService.post(API_ENDPOINTS.MARK_MESSAGES_READ(rentalId));
  return response.data;
};
