import apiService from './apiService';
import { API_ENDPOINTS } from '../utils/apiConstants';

export const registerUser = async (firstName, lastName, email, password, confirmPassword) => {
  const response = await apiService.post(API_ENDPOINTS.REGISTER, {
    firstName,
    lastName,
    email,
    password,
    confirmPassword,
  });
  return response.data;
};

export const loginUser = async (email, password) => {
  const response = await apiService.post(API_ENDPOINTS.LOGIN, { email, password });
  return response.data;
};

export const logoutUser = async () => {
  const response = await apiService.post(API_ENDPOINTS.LOGOUT);
  return response.data;
};

export const getProfile = async () => {
  const response = await apiService.get(API_ENDPOINTS.PROFILE);
  return response.data;
};

export const sendPhoneOtp = async (phoneNumber) => {
  const response = await apiService.post(API_ENDPOINTS.SEND_PHONE_OTP, { phoneNumber });
  return response.data;
};

export const verifyPhoneOtp = async (otp) => {
  const response = await apiService.post(API_ENDPOINTS.VERIFY_PHONE_OTP, { otp });
  return response.data;
};

export const verifyEmail = async (token) => {
  const response = await apiService.get(API_ENDPOINTS.VERIFY_EMAIL(token));
  return response.data;
};

export const forgotPassword = async (email) => {
  const response = await apiService.post(API_ENDPOINTS.FORGOT_PASSWORD, { email });
  return response.data;
};

export const resetPassword = async (token, password, confirmPassword) => {
  const response = await apiService.post(API_ENDPOINTS.RESET_PASSWORD(token), {
    password,
    confirmPassword,
  });
  return response.data;
};

export const changePassword = async (currentPassword, newPassword, confirmNewPassword) => {
  const response = await apiService.put(API_ENDPOINTS.CHANGE_PASSWORD, {
    currentPassword,
    newPassword,
    confirmNewPassword,
  });
  return response.data;
};

export const resendVerificationEmail = async () => {
  const response = await apiService.post(API_ENDPOINTS.RESEND_VERIFICATION);
  return response.data;
};

export const refreshToken = async () => {
  const response = await apiService.post(API_ENDPOINTS.REFRESH_TOKEN);
  return response.data;
};
