import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import http, { ADMIN_TOKEN_KEY } from '../../shared/services/http.js';

const Ctx = createContext(null);
export const useAdminAuth = () => useContext(Ctx);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return setLoading(false);
    http
      .get('/auth/me')
      .then((r) => (r.data.user.role === 'admin' ? setAdmin(r.data.user) : localStorage.removeItem(ADMIN_TOKEN_KEY)))
      .catch(() => localStorage.removeItem(ADMIN_TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await http.post('/auth/admin-login', { email, password });
    localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
    setAdmin(data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdmin(null);
  }, []);

  return <Ctx.Provider value={{ admin, loading, login, logout }}>{children}</Ctx.Provider>;
}
