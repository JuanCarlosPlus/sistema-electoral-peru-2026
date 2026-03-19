import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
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
  national:   ()               => api.get('/coverage/national'),
  departments:()               => api.get('/coverage/departments'),
  department: (code)           => api.get(`/coverage/department/${code}`),
  province:   (code)           => api.get(`/coverage/province/${code}`),
  district:   (ubigeo)         => api.get(`/coverage/district/${ubigeo}`),
  local:      (ubigeo, idLocal)=> api.get(`/coverage/local/${ubigeo}/${idLocal}`),
};

// Personeros
export const personeroAPI = {
  create:             (data)            => api.post('/personeros', data),
  registroAsistido:   (data)            => api.post('/personeros/registro-asistido', data),
  validateDni:        (dni)             => api.post('/personeros/validate-dni', { dni }),
  list:               (params)          => api.get('/personeros', { params }),
  getByDni:           (dni)             => api.get(`/personeros/by-dni/${dni}`),
  get:                (id)              => api.get(`/personeros/${id}`),
  update:             (id, data)        => api.put(`/personeros/${id}`, data),
  updateConfirmacion: (id, data)        => api.put(`/personeros/${id}/confirmacion`, data),
  exportByLocal:      (ubigeo, localId) => api.get('/personeros/export-local', { params: { ubigeo, localId } }),
  stats:              ()                => api.get('/personeros/stats/summary'),
};

// Mesas
export const mesaAPI = {
  list:  (params) => api.get('/mesas', { params }),
  get:   (mesa)   => api.get(`/mesas/${mesa}`),
  stats: ()       => api.get('/mesas/stats/summary'),
};

// Locales
export const localAPI = {
  list:       (params) => api.get('/locales', { params }),
  byDistrict: (ubigeo) => api.get(`/locales/by-district/${ubigeo}`),
};

// Assignments
export const assignmentAPI = {
  autoAssign: ()                           => api.post('/assignments/auto-assign'),
  assign:     (personeroId, mesa)          => api.post('/assignments/assign', { personeroId, mesa }),
  forzar:     (personeroId, mesa, motivo)  => api.post('/assignments/forzar', { personeroId, mesa, motivo }),
  confirm:    (mesa)                       => api.post(`/assignments/confirm/${mesa}`),
  unassign:   (mesa)                       => api.post(`/assignments/unassign/${mesa}`),
  log:        (params)                     => api.get('/assignments/log', { params }),
};

// Directivos
export const directivoAPI = {
  list:   (params)   => api.get('/directivos', { params }),
  create: (data)     => api.post('/directivos', data),
  update: (id, data) => api.put(`/directivos/${id}`, data),
  delete: (id)       => api.delete(`/directivos/${id}`),
};

// Cargos
export const cargoAPI = {
  list:   ()         => api.get('/cargos'),
  create: (data)     => api.post('/cargos', data),
  update: (id, data) => api.put(`/cargos/${id}`, data),
  delete: (id)       => api.delete(`/cargos/${id}`),
};

// Invitaciones
export const invitacionAPI = {
  list:             (params) => api.get('/invitaciones', { params }),
  create:           (data)   => api.post('/invitaciones', data),
  stats:            ()       => api.get('/invitaciones/stats'),
  check:            (dni)    => api.get(`/invitaciones/check/${dni}`),
  marcarRegistrado: (dni)    => api.put(`/invitaciones/marcar-registrado/${dni}`),
};

// Parametros del sistema
export const parametroAPI = {
  list:   ()            => api.get('/parametros'),
  get:    (clave)       => api.get(`/parametros/${clave}`),
  create: (data)        => api.post('/parametros', data),
  update: (clave, data) => api.put(`/parametros/${clave}`, data),
  seed:   ()            => api.post('/parametros/seed'),
};
