import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5200/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const isAuthRequest = config.url?.includes('/auth/');

  if (isAuthRequest) {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;

export const uploadReconciliationFile = async (formData: FormData): Promise<{ blob: Blob, criticalCount: number }> => {
  const response = await api.post('/Reconciliation/compare', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    responseType: 'blob', // Important for file download
  });
  
  const criticalCountStr = response.headers['x-critical-alerts-count'];
  const criticalCount = criticalCountStr ? parseInt(criticalCountStr, 10) : 0;
  
  return { blob: response.data, criticalCount };
};
