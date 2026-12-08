import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const stored = localStorage.getItem('swiftparcel-auth');
    return stored ? JSON.parse(stored) : { customer: null, token: null, role: null };
  } catch {
    localStorage.removeItem('swiftparcel-auth');
    return { customer: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const login = useCallback(async (email, password) => {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const nextAuth = { customer: result.customer, token: result.token, role: result.customer.role };
    localStorage.setItem('swiftparcel-auth', JSON.stringify(nextAuth));
    setAuth(nextAuth);
    return nextAuth;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('swiftparcel-auth');
    setAuth({ customer: null, token: null, role: null });
  }, []);

  const value = useMemo(() => ({ ...auth, login, logout }), [auth, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
