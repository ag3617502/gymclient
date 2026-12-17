import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../lib/api';

/**
 * GET `url` with `params`, refetching when they change.
 * Ignores out-of-order responses so fast filter changes never show stale data.
 */
export function useFetch(url, params) {
  const [state, setState] = useState({ url, data: null, error: null, loading: Boolean(url) });
  const reqId = useRef(0);
  const key = JSON.stringify(params || {});

  const load = useCallback(async () => {
    if (!url) {
      reqId.current += 1;
      setState({ url: null, data: null, error: null, loading: false });
      return;
    }
    const id = ++reqId.current;
    setState((prev) => ({
      url,
      data: prev.url === url ? prev.data : null,
      error: null,
      loading: true,
    }));
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      if (id === reqId.current) setState({ url, data: res.data, error: null, loading: false });
    } catch (err) {
      if (id === reqId.current) {
        setState((prev) => ({
          url,
          data: prev.url === url ? prev.data : null,
          error: errorMessage(err),
          loading: false,
        }));
      }
    }
  }, [url, key]);

  useEffect(() => {
    load();
  }, [load]);

  const sameUrl = state.url === url;
  return {
    data: sameUrl ? state.data : null,
    error: sameUrl ? state.error : null,
    loading: sameUrl ? state.loading : Boolean(url),
    reload: load,
  };
}

/** Debounces a fast-changing value (search boxes). */
export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
