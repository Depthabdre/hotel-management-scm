// frontend/src/lib/api/axios.instance.ts
import axios, { InternalAxiosRequestConfig, AxiosError } from 'axios';
import { useAuthStore } from '@/store/auth.store';
import Cookies from 'js-cookie';
import { APP_CONSTANTS } from '@/lib/config/constants';
import { HmsError } from '@/types/error';
import { ApiErrorResponse } from '@/types/auth';

const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Helper to safely get access & refresh tokens even before Zustand async hydration completes
export const getStoredTokens = (): { accessToken: string | null; refreshToken: string | null } => {
  let accessToken = useAuthStore.getState().accessToken;
  let refreshToken = useAuthStore.getState().refreshToken;

  if (typeof window !== 'undefined') {
    if (!accessToken) {
      accessToken = Cookies.get(APP_CONSTANTS.AUTH_COOKIE_KEY) || null;
    }
    if (!accessToken || !refreshToken) {
      try {
        const rawStorage = localStorage.getItem('hms-auth-storage');
        if (rawStorage) {
          const parsed = JSON.parse(rawStorage);
          if (!accessToken && parsed?.state?.accessToken) {
            accessToken = parsed.state.accessToken;
          }
          if (!refreshToken && parsed?.state?.refreshToken) {
            refreshToken = parsed.state.refreshToken;
          }
        }
      } catch {
        // ignore parse error
      }
    }
  }

  return { accessToken, refreshToken };
};

// Helper to normalize any error into our strict HmsError type
const normalizeError = (error: AxiosError<ApiErrorResponse>): HmsError => {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return new HmsError(
        'The request took too long. Please check your connection and try again.',
        'REQUEST_TIMEOUT',
        408,
        true
      );
    }
    return new HmsError(
      'Cannot connect to the server. Please check your internet connection.',
      'NETWORK_OFFLINE',
      0,
      true
    );
  }

  const status = error.response.status;
  const data = error.response.data;
  const message = data?.message || 'An unexpected error occurred.';
  const code = data?.code || (status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST');

  return new HmsError(message, code, status);
};

// Mutex & Promise Queue for concurrent 401s
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, newAccessToken: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(newAccessToken as string);
    }
  });
  failedQueue = [];
};

// --- REQUEST INTERCEPTOR ---
api.interceptors.request.use(
  (config) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return Promise.reject(new HmsError(
        'No internet connection. Please check your network and try again.',
        'NETWORK_OFFLINE',
        0,
        true
      ));
    }

    const { accessToken } = getStoredTokens();
    if (accessToken && config.headers) {
      if (typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Bearer ${accessToken}`);
      } else {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }
    return config;
  },
  (error: unknown) => Promise.reject(error)
);

// --- RESPONSE INTERCEPTOR ---
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean; _hasBeenRetried?: boolean }) | undefined;

    if (!originalRequest) {
      return Promise.reject(normalizeError(error as AxiosError<ApiErrorResponse>));
    }

    const isAuthRoute =
      originalRequest.url?.includes('/api/v1/auth/login') ||
      originalRequest.url?.includes('/api/v1/auth/refresh') ||
      originalRequest.url?.includes('/api/v1/auth/forgot-password') ||
      originalRequest.url?.includes('/api/v1/auth/reset-password');

    const is401 = error.response?.status === 401;
    const hasAlreadyRetried = originalRequest._retry || originalRequest._hasBeenRetried;

    // Handle token refresh on 401
    if (is401 && !hasAlreadyRetried && !isAuthRoute) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newAccessToken) => {
            originalRequest._retry = true;
            originalRequest._hasBeenRetried = true;
            if (originalRequest.headers) {
              if (typeof originalRequest.headers.set === 'function') {
                originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
              } else {
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
              }
            }
            return api(originalRequest);
          })
          .catch((err: unknown) => Promise.reject(err));
      }

      originalRequest._retry = true;
      originalRequest._hasBeenRetried = true;
      isRefreshing = true;

      try {
        const { refreshToken } = getStoredTokens();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Isolated plain axios call to prevent recursive interceptor loops
        const refreshResponse = await axios.post(`${baseURL}/api/v1/auth/refresh`, {
          refreshToken,
        });

        const newAccessToken = refreshResponse.data?.data?.accessToken;
        const newRefreshToken = refreshResponse.data?.data?.refreshToken || refreshToken;

        if (!newAccessToken) {
          throw new Error('Invalid token refresh payload');
        }

        // Update in-memory state and localStorage
        useAuthStore.getState().updateTokens(newAccessToken, newRefreshToken);

        // Update cookie
        Cookies.set(APP_CONSTANTS.AUTH_COOKIE_KEY, newAccessToken, {
          expires: 7,
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        });

        // Drain pending queue
        processQueue(null, newAccessToken);

        // Update current failed request header and re-execute
        if (originalRequest.headers) {
          if (typeof originalRequest.headers.set === 'function') {
            originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
          } else {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
        }
        return api(originalRequest);

      } catch (refreshError: unknown) {
        processQueue(refreshError, null);

        useAuthStore.getState().logout();
        Cookies.remove(APP_CONSTANTS.AUTH_COOKIE_KEY, { path: '/' });

        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }

        return Promise.reject(normalizeError(refreshError as AxiosError<ApiErrorResponse>));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeError(error as AxiosError<ApiErrorResponse>));
  }
);