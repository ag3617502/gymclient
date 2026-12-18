import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

/** Single axios instance. Auth is an httpOnly cookie, so no token handling in JS. */
export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.startsWith('/auth/')) onUnauthorized();
    return Promise.reject(err);
  },
);

export const errorMessage = (err) =>
  err?.response?.data?.message || (err?.code === 'ECONNABORTED' ? 'Request timed out' : err?.message) || 'Something went wrong';

/** Drops empty values so they are not sent as query params. */
export const cleanParams = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== 'all'));
