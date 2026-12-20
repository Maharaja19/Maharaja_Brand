import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth-storage');
    if (token) {
      try {
        const parsed = JSON.parse(token);
        if (parsed.state?.accessToken) {
          config.headers.Authorization = `Bearer ${parsed.state.accessToken}`;
        }
      } catch {
        // Ignore parsing errors
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('auth-storage');
        if (refreshToken) {
          const parsed = JSON.parse(refreshToken);
          if (parsed.state?.refreshToken) {
            const response = await axios.post(
              `${API_BASE_URL}/auth/refresh`,
              { refreshToken: parsed.state.refreshToken },
              { withCredentials: true }
            );
            const { accessToken, refreshToken: newRefreshToken } = response.data.data;

            const authStorage = JSON.parse(localStorage.getItem('auth-storage') || '{}');
            authStorage.state = {
              ...authStorage.state,
              accessToken,
              refreshToken: newRefreshToken,
            };
            localStorage.setItem('auth-storage', JSON.stringify(authStorage));

            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return api(originalRequest);
          }
        }
      } catch {
        localStorage.removeItem('auth-storage');
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;