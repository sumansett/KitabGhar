import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const FILES_URL = import.meta.env.VITE_FILES_URL || API_URL.replace(/\/api\/?$/, '');
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'KitabGhar';
export const CURRENCY = import.meta.env.VITE_CURRENCY || '₹';
export const TOKEN_KEY = 'kg_token';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errMsg = (e) => {
  if (e?.response?.data?.message) return e.response.data.message;
  if (!e?.response && e?.message === 'Network Error') {
    return `Cannot reach the backend server (${API_URL}). Make sure the backend is running and allows this site in CLIENT_URL.`;
  }
  return e?.message || 'Something went wrong';
};
export const money = (n) => (n > 0 ? `${CURRENCY}${n}` : 'Free');

export default api;
