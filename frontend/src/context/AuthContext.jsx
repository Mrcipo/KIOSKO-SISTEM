import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [sessionMessage, setSessionMessage] = useState('');

  const clearSession = useCallback((message = '') => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setSessionMessage(message);
  }, []);

  const setSession = useCallback(({ user: nextUser, token }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
    setSessionMessage('');
    return nextUser;
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => clearSession('Tu sesión expiró. Iniciá sesión nuevamente.'));
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    });
    return setSession(data);
  }, [setSession]);

  const register = useCallback(async ({ name, email, password }) => {
    const { data } = await api.post('/auth/register', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
    return setSession(data);
  }, [setSession]);

  const logout = useCallback(() => {
    clearSession('');
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      clearSession,
      sessionMessage,
      clearSessionMessage: () => setSessionMessage(''),
      isAdmin: user?.role === 'admin',
      isAuthenticated: Boolean(user),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
