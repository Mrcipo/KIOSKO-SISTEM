import axios from 'axios';

const api = axios.create({ baseURL: '/api' });
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const { config, response } = err;

    if (response?.status === 401) {
      unauthorizedHandler?.();
      return Promise.reject(err);
    }

    // Retry once for network errors (no response) or 5xx server errors
    const retryable = !response || response.status >= 500;
    if (config && !config._retry && retryable) {
      config._retry = true;
      await new Promise(r => setTimeout(r, 800));
      return api(config);
    }

    return Promise.reject(err);
  }
);

export default api;
