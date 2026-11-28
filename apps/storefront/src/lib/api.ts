import axios from 'axios';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || '/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('av_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    let guestId = localStorage.getItem('av_guest_session');
    if (!guestId) {
      guestId = crypto.randomUUID();
      localStorage.setItem('av_guest_session', guestId);
    }
    config.headers['x-guest-session'] = guestId;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as { _retry?: boolean; headers?: Record<string, string>; url?: string };
    if (
      typeof window !== 'undefined' &&
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/refresh') &&
      localStorage.getItem('av_access_token')
    ) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = axios
          .post<{ data: { accessToken: string } }>(`${API_URL}/auth/refresh`, {}, { withCredentials: true })
          .then((res) => {
            const newToken = res.data.data.accessToken;
            localStorage.setItem('av_access_token', newToken);
            return newToken;
          })
          .catch(() => {
            localStorage.removeItem('av_access_token');
            return null;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${nextToken}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

export function formatINR(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
