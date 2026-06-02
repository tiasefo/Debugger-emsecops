import axios from 'axios';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    // Add auth token from localStorage if available
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add API key if available
    const apiKey = localStorage.getItem('api_key');
    if (apiKey) {
      config.headers['X-API-Key'] = apiKey;
    }
    
    // Add request ID for tracking
    config.headers['X-Request-ID'] = generateRequestId();
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    // Handle common error cases
    if (error.response?.status === 401) {
      // Unauthorized - clear auth and redirect to login
      localStorage.removeItem('auth_token');
      localStorage.removeItem('api_key');
      window.location.href = '/login';
    } else if (error.response?.status === 403) {
      // Forbidden - insufficient permissions
      throw new Error('Insufficient permissions to access this resource');
    } else if (error.response?.status === 429) {
      // Rate limited
      throw new Error('Too many requests. Please try again later.');
    } else if (error.response?.status >= 500) {
      // Server error
      throw new Error('Server error. Please try again later.');
    } else if (error.code === 'ECONNABORTED') {
      // Timeout
      throw new Error('Request timed out. Please try again.');
    } else if (error.code === 'NETWORK_ERROR') {
      // Network error
      throw new Error('Network error. Please check your connection.');
    }
    
    // Pass through the error
    throw error;
  }
);

// Helper function to generate request ID
function generateRequestId() {
  return 'req_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
}

// API methods for different endpoints
export const apiMethods = {
  // Health and system status
  health: () => api.get('/health'),
  
  // Authentication
  login: (credentials) => api.post('/api/auth/login', credentials),
  logout: () => api.post('/api/auth/logout'),
  
  // Dashboard
  getDashboardStats: () => api.get('/api/v1/dashboard/stats'),
  
  // Tenants
  getTenants: (params = {}) => api.get('/api/v1/tenants', { params }),
  getTenant: (id) => api.get(`/api/v1/tenants/${id}`),
  createTenant: (data) => api.post('/api/v1/tenants', data),
  updateTenant: (id, data) => api.put(`/api/v1/tenants/${id}`, data),
  deleteTenant: (id) => api.delete(`/api/v1/tenants/${id}`),
  
  // Projects
  getProjects: (params = {}) => api.get('/api/v1/projects', { params }),
  getProject: (id) => api.get(`/api/v1/projects/${id}`),
  createProject: (data) => api.post('/api/v1/projects', data),
  updateProject: (id, data) => api.put(`/api/v1/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/api/v1/projects/${id}`),
  
  // Scans
  getScans: (params = {}) => api.get('/api/v1/scans', { params }),
  getScan: (id) => api.get(`/api/v1/scans/${id}`),
  createScan: (data) => api.post('/api/v1/scans', data),
  cancelScan: (id) => api.post(`/api/v1/scans/${id}/cancel`),
  
  // Findings
  getFindings: (params = {}) => api.get('/api/v1/findings', { params }),
  getFinding: (id) => api.get(`/api/v1/findings/${id}`),
  updateFinding: (id, data) => api.put(`/api/v1/findings/${id}`, data),
  
  // Incidents
  getIncidents: (params = {}) => api.get('/api/v1/incidents', { params }),
  getIncident: (id) => api.get(`/api/v1/incidents/${id}`),
  updateIncident: (id, data) => api.put(`/api/v1/incidents/${id}`, data),
  resolveIncident: (id, data) => api.post(`/api/v1/incidents/${id}/resolve`, data),
  
  // Alert Rules
  getAlertRules: (params = {}) => api.get('/api/v1/rules', { params }),
  getAlertRule: (id) => api.get(`/api/v1/rules/${id}`),
  createAlertRule: (data) => api.post('/api/v1/rules', data),
  updateAlertRule: (id, data) => api.put(`/api/v1/rules/${id}`, data),
  deleteAlertRule: (id) => api.delete(`/api/v1/rules/${id}`),
  enableAlertRule: (id) => api.post(`/api/v1/rules/${id}/enable`),
  disableAlertRule: (id) => api.post(`/api/v1/rules/${id}/disable`),
  
  // Notifications
  getNotifications: (params = {}) => api.get('/api/v1/notifications', { params }),
  markNotificationAsRead: (id) => api.put(`/api/v1/notifications/${id}/read`),
  markAllNotificationsAsRead: () => api.put('/api/v1/notifications/read-all'),
  
  // API Keys
  getApiKeys: (params = {}) => api.get('/api/v1/api-keys', { params }),
  createApiKey: (data) => api.post('/api/v1/api-keys', data),
  revokeApiKey: (id) => api.delete(`/api/v1/api-keys/${id}`),
  
  // Users
  getUsers: (params = {}) => api.get('/api/v1/users', { params }),
  getUser: (id) => api.get(`/api/v1/users/${id}`),
  createUser: (data) => api.post('/api/v1/users', data),
  updateUser: (id, data) => api.put(`/api/v1/users/${id}`, data),
  deleteUser: (id) => api.delete(`/api/v1/users/${id}`),
  
  // System Settings
  getSystemSettings: () => api.get('/api/v1/settings'),
  updateSystemSettings: (data) => api.put('/api/v1/settings', data),
  
  // Reports
  generateReport: (projectId, type) => api.post(`/api/v1/reports/${projectId}`, { type }),
  getReports: (params = {}) => api.get('/api/v1/reports', { params }),
  getReport: (id) => api.get(`/api/v1/reports/${id}`),
};

// Export the main api instance and methods
export default api;
export { apiMethods };
