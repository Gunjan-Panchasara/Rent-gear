import apiService from './apiService';

const BASE = '/admin';

export const getAdminDashboard = () => apiService.get(`${BASE}/dashboard`);

// Users
export const adminListUsers = (params) => apiService.get(`${BASE}/users`, { params });
export const adminGetUser = (id) => apiService.get(`${BASE}/users/${id}`);
export const adminBanUser = (id, reason) => apiService.post(`${BASE}/users/${id}/ban`, { reason });
export const adminUnbanUser = (id) => apiService.post(`${BASE}/users/${id}/unban`);
export const adminUpdateUserRole = (id, role) => apiService.patch(`${BASE}/users/${id}/role`, { role });

// Items
export const adminListItems = (params) => apiService.get(`${BASE}/items`, { params });
export const adminDeleteItem = (id) => apiService.delete(`${BASE}/items/${id}`);

// Rentals
export const adminListRentals = (params) => apiService.get(`${BASE}/rentals`, { params });
export const adminGetRental = (id) => apiService.get(`${BASE}/rentals/${id}`);

// Support
export const adminListTickets = (params) => apiService.get(`${BASE}/support`, { params });

// Logs
export const adminGetLogs = (params) => apiService.get(`${BASE}/logs`, { params });
