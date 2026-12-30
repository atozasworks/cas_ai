import axios from 'axios';
import { getRuntimeConfig, loadRuntimeConfig } from './runtimeConfig';

const initialRuntimeConfig = getRuntimeConfig();

const api = axios.create({
  baseURL: initialRuntimeConfig.apiUrl || '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export const setApiBaseUrl = (baseUrl) => {
  const normalized = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (normalized) {
    api.defaults.baseURL = normalized;
  }
};







api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cas_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthAttempt = requestUrl.includes('/auth/login')
      || requestUrl.includes('/auth/request-otp')
      || requestUrl.includes('/auth/register')
      || requestUrl.includes('/auth/register-otp')
      || requestUrl.includes('/auth/verify-signup-otp')
      || requestUrl.includes('/auth/google');

    if (error.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem('cas_token');
      localStorage.removeItem('cas_user');
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error);
  }
);

const parseSameOriginJson = async (response) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
};

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  requestOtp: (data) => api.post('/auth/request-otp', data),
  registerWithOtp: (data) => api.post('/auth/register-otp', data),
  verifySignupOtp: (data) => api.post('/auth/verify-signup-otp', data),
  login: (data) => api.post('/auth/login', data),
  googleAuth: (data) => api.post('/auth/google', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
  updatePreferences: (data) => api.patch('/auth/preferences', data),
  addEmergencyContact: (data) => api.post('/auth/emergency-contacts', data),
  removeEmergencyContact: (phone) => api.delete(`/auth/emergency-contacts/${encodeURIComponent(phone)}`),
  getAtozasMe: () => fetch('/api/auth/atozas/me', {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  }).then(parseSameOriginJson),
  atozasLogout: () => fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  }).then(parseSameOriginJson),
};

export const vehicleAPI = {
  create: (data) => api.post('/vehicles', data),
  getAll: () => api.get('/vehicles'),
  getAllForMap: () => api.get('/vehicles/map-all'),
  /** The vehicle types and, for each, its makes and their models. */
  getCatalog: () => api.get('/vehicles/catalog'),
  getById: (id) => api.get(`/vehicles/${id}`),
  update: (id, data) => api.patch(`/vehicles/${id}`, data),
  remove: (id) => api.delete(`/vehicles/${id}`),
  siren: (id, position) => api.post(`/vehicles/${id}/siren`, position),
};

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getDriverScore: () => api.get('/analytics/driver-score'),
  getRiskEvents: (params) => api.get('/analytics/risk-events', { params }),
  getTrips: (params) => api.get('/analytics/trips', { params }),
  getIncidents: (params) => api.get('/analytics/incidents', { params }),
};

export const blackSpotAPI = {
  list: () => api.get('/blackspots'),
  near: (lat, lng, radius) => api.get('/blackspots', { params: { lat, lng, radius } }),
  suggest: (data) => api.post('/blackspots/suggest', data),
  mine: () => api.get('/blackspots/mine'),
};

export const hazardAPI = {
  near: (lat, lng, radius) => api.get('/hazards', { params: { lat, lng, radius } }),
  report: (data) => api.post('/hazards', data),
  vote: (id, present) => api.post(`/hazards/${id}/vote`, { present }),
};

export const tripAPI = {
  start: (destination) => api.post('/trips', { destination }),
  active: () => api.get('/trips/active'),
  update: (id, data) => api.post(`/trips/${id}/update`, data),
  end: (id, arrived) => api.post(`/trips/${id}/end`, { arrived }),
};

export const roadUserAPI = {
  position: (data) => api.post('/road-users/position', data),
  stop: () => api.post('/road-users/stop'),
};

/** For the family's page: no account, so nothing about this browser's login is sent. */
export const getSharedTrip = async (token) => {
  const { apiUrl } = await loadRuntimeConfig();
  return parseSameOriginJson(await fetch(`${apiUrl}/trips/shared/${encodeURIComponent(token)}`, {
    cache: 'no-store', credentials: 'omit',
  }));
};

/**
 * The published Privacy Policy ('privacy') or Terms & Conditions ('terms'). Open to everyone, so
 * nothing about this browser's login is sent. `document` is null while nothing was published.
 */
export const getLegalDocument = async (type) => {
  const { apiUrl } = await loadRuntimeConfig();
  return parseSameOriginJson(await fetch(`${apiUrl}/legal/${encodeURIComponent(type)}`, {
    cache: 'no-store', credentials: 'omit',
  }));
};

export const aiAPI = {
  chat: (message, drivingContext, history) => api.post('/ai/chat', { message, drivingContext, history }),
};

export default api;
