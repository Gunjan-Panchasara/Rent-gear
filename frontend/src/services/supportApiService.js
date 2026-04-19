import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const createSupportTicket = async (ticketData) => {
  const response = await apiService.post(API_ENDPOINTS.SUPPORT_TICKETS, ticketData);
  return response.data;
};

export const listSupportTickets = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });
  const response = await apiService.get(`${API_ENDPOINTS.SUPPORT_TICKETS}?${params.toString()}`);
  return response.data;
};

export const getSupportTicketById = async (id) => {
  const response = await apiService.get(API_ENDPOINTS.SUPPORT_TICKET_BY_ID(id));
  return response.data;
};

export const addSupportTicketMessage = async (id, content) => {
  const response = await apiService.post(API_ENDPOINTS.SUPPORT_TICKET_MESSAGE(id), { content });
  return response.data;
};
