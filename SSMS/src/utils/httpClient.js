import axios from 'axios';
import { url as API_BASE_URL } from './Constants';

const client = axios.create({ baseURL: API_BASE_URL });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

export default client;

client.interceptors.response.use((r)=>r, (error)=>{ if (error?.response?.status === 401) { try { localStorage.clear(); } catch {} if (typeof window !== 'undefined') { import('react-toastify').then(({ toast })=> toast.error('Session expired. Please log in again.')); window.location.href = '/login'; } } return Promise.reject(error); });
