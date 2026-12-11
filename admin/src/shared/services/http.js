import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const FILES_URL = import.meta.env.VITE_FILES_URL || API_URL.replace(/\/api\/?$/, '');
export const CURRENCY = import.meta.env.VITE_CURRENCY || '₹';
export const ADMIN_TOKEN_KEY = 'kg_admin_token';

const http = axios.create({ baseURL: API_URL });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expires, send the admin back to the login screen
http.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && !error.config.url.includes('admin-login')) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const errMsg = (e) => {
  if (e?.response?.data?.message) return e.response.data.message;
  if (!e?.response && e?.message === 'Network Error') {
    return `Cannot reach the backend server (${API_URL}). Make sure the backend is running and allows this site in ADMIN_URL.`;
  }
  return e?.message || 'Something went wrong';
};
export const money = (n = 0) => `${CURRENCY}${Number(n).toLocaleString('en-IN')}`;
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const fmtDateTime = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export default http;
