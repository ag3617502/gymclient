import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler } from '../lib/api';
import { setCurrency } from '../lib/format';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, tenant: null, loading: true });

  const setSession = useCallback(({ user, tenant }) => {
    setCurrency(tenant?.currency);
    setState({ user, tenant, loading: false });
  }, []);

  const clear = useCallback(() => setState({ user: null, tenant: null, loading: false }), []);

  useEffect(() => {
    setUnauthorizedHandler(clear);
    api
      .get('/auth/me')
      .then((r) => setSession(r.data))
      .catch(clear);
  }, [clear, setSession]);

  const value = useMemo(
    () => ({
      ...state,
      login: async (email, password) => setSession((await api.post('/auth/login', { email, password })).data),
      register: async (payload) => setSession((await api.post('/auth/register', payload)).data),
      logout: async () => {
        await api.post('/auth/logout').catch(() => {});
        clear();
      },
      refreshTenant: (tenant) => setSession({ user: state.user, tenant }),
      can: (...roles) => Boolean(state.user && roles.includes(state.user.role)),
    }),
    [state, setSession, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
