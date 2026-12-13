import axios from 'axios';
import type { ApiErrorResponse } from '../types';

export const TOKEN_STORAGE_KEY = 'cloudesk_token';
export const AUTH_EXPIRED_EVENT = 'cloudesk:auth-expired';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT from localStorage automatically on every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatically clear expired/invalid sessions during active usage
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthSubmission =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      if (!isAuthSubmission && localStorage.getItem(TOKEN_STORAGE_KEY)) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      }
    }
    return Promise.reject(error);
  }
);

export const extractApiError = (error: unknown, fallbackMessage: string): string => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;
    if (data?.message) {
      return data.message;
    }
    if (!error.response) {
      return 'Unable to reach the CloudDesk API. Please ensure the backend server is running.';
    }
  }

  return fallbackMessage;
};

export default api;
