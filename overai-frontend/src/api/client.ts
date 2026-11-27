import axios from 'axios';
import { isJwtExpired } from '../utils/format';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081';

export class ApiError extends Error {
  status?: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status?: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

apiClient.interceptors.request.use(
  (config) => {
    const url = config.url || '';
    const isAuthEndpoint = url.startsWith('/auth/') || url.includes('/auth/');
    if (!isAuthEndpoint) {
      const token = localStorage.getItem('token');
      if (token) {
        if (isJwtExpired(token)) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.dispatchEvent(new CustomEvent('auth:unauthorized'));
          return Promise.reject(new ApiError('Session expired. Please sign in again.', 401));
        }
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

function extractErrorMessage(data: unknown, status?: number, fallback?: string): {
  message: string;
  fieldErrors?: Record<string, string>;
} {
  if (data && typeof data === 'object') {
    const body = data as { message?: unknown; data?: unknown };
    if (
      status === 400 &&
      body.data &&
      typeof body.data === 'object' &&
      !Array.isArray(body.data)
    ) {
      const fieldErrors: Record<string, string> = {};
      for (const [k, v] of Object.entries(body.data as Record<string, unknown>)) {
        if (typeof v === 'string' && v.trim()) {
          fieldErrors[k] = v;
        }
      }
      const joined = Object.values(fieldErrors).join('. ');
      if (joined) {
        return { message: joined, fieldErrors };
      }
    }
    if (typeof body.message === 'string' && body.message.trim()) {
      return { message: body.message };
    }
  }

  if (status === 413) {
    return { message: 'Upload exceeds size limit (25 MB per file, 50 MB total).' };
  }
  if (status === 403) {
    return { message: 'You do not have permission to access this resource.' };
  }
  return { message: fallback || 'An unexpected error occurred.' };
}

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return Promise.reject(
          new ApiError('Request timed out. Document processing or AI response took too long.')
        );
      }
      return Promise.reject(
        new ApiError(`Cannot connect to backend at ${API_BASE_URL}. Ensure the server is running.`)
      );
    }

    const status: number = error.response.status;
    const url: string = error.config?.url || '';
    const isAuthEndpoint = url.startsWith('/auth/') || url.includes('/auth/');
    const { message, fieldErrors } = extractErrorMessage(
      error.response.data,
      status,
      error.message
    );

    // Only 401 means missing/expired authentication; 403 is authorization denial
    if (!isAuthEndpoint && status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      return Promise.reject(
        new ApiError(
          message || 'Session expired or not authenticated. Please sign in.',
          401,
          fieldErrors
        )
      );
    }

    return Promise.reject(new ApiError(message, status, fieldErrors));
  }
);

export default apiClient;
