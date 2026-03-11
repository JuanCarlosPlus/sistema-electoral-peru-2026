import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
});

// Request interceptor: attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Don't redirect if already on login or public pages
      if (!window.location.pathname.includes('/login') &&
          !window.location.pathname.includes('/registro')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
};

// Coverage
export const coverageAPI = {
  national: () => api.get('/coverage/national'),
  departments: () => api.get('/coverage/departments'),
  department: (code) => api.get(`/coverage/department/${code}`),
  province: (code) => api.get(`/coverage/province/${code}`),
  district: (ubigeo) => api.get(`/coverage/district/${ubigeo}`),
  local: (ubigeo, idLocal) => api.get(`/coverage/local/${ubigeo}/${idLocal}`),
};

// Personeros
export const personeroAPI = {
  create: (data) => api.post('/personeros', data),
  validateDni: (dni) => api.post('/personeros/validate-dni', { dni }),
  lookupDni: (dni) => api.post('/personeros/lookup-dni', { dni }),
  list: (params) => api.get('/personeros', { params }),
  getByDni: (dni) => api.get(`/personeros/by-dni/${dni}`),
  stats: () => api.get('/personeros/stats/summary'),
};

// Mesas
export const mesaAPI = {
  list: (params) => api.get('/mesas', { params }),
  get: (mesa) => api.get(`/mesas/${mesa}`),
  stats: () => api.get('/mesas/stats/summary'),
};

// Locales
export const localAPI = {
  list: (params) => api.get('/locales', { params }),
  byDistrict: (ubigeo) => api.get(`/locales/by-district/${ubigeo}`),
};

// Assignments
export const assignmentAPI = {
  autoAssign: () => api.post('/assignments/auto-assign'),
  assign: (personeroId, mesa) => api.post('/assignments/assign', { personeroId, mesa }),
  confirm: (mesa) => api.post(`/assignments/confirm/${mesa}`),
  unassign: (mesa) => api.post(`/assignments/unassign/${mesa}`),
  log: (params) => api.get('/assignments/log', { params }),
};
