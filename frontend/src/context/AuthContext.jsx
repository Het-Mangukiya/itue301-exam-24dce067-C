import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'swiftparcel-auth';

function readStoredAuth() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : { customer: null, token: null, role: null };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return { customer: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth({ customer: null, token: null, role: null });
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const nextAuth = { customer: result.customer, token: result.token, role: result.customer.role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
    setAuth(nextAuth);
    return nextAuth;
  }, []);

  const register = useCallback(async ({ name, email, phone, password }) => {
    await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    });
    return login(email, password);
  }, [login]);

  useEffect(() => {
    if (!auth.token) return;
    let active = true;
    apiRequest('/auth/me', { token: auth.token })
      .then((result) => {
        if (!active || !result.customer) return;
        const nextAuth = { customer: result.customer, token: auth.token, role: result.customer.role };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
        setAuth(nextAuth);
      })
      .catch((error) => {
        if (active && error.status === 401) {
          logout();
        }
      });
    return () => { active = false; };
  }, [auth.token, logout]);

  const value = useMemo(() => ({ ...auth, login, register, logout }), [auth, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
