import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [integrations, setIntegrations] = useState({
    googleConfigured: false,
    aiConfigured: false,
    mode: 'sandbox',
    tokenHealth: 'missing',
    connectedCount: 0,
    lastSyncAt: null,
  });
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/me');
      setUser(data.user || null);
      if (data.integrations) setIntegrations(data.integrations);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email, password, rememberMe) => {
    const data = await api.post('/api/auth/login', { email, password, rememberMe });
    setUser(data.user);
    await refreshAuth();
    return data.user;
  };

  const register = async (name, email, password) => {
    const data = await api.post('/api/auth/register', { name, email, password });
    setUser(data.user);
    await refreshAuth();
    return data.user;
  };

  const loginDemo = async () => {
    const data = await api.post('/api/auth/demo', {});
    setUser(data.user);
    await refreshAuth();
    return data.user;
  };

  const logout = async () => {
    await api.post('/api/auth/logout', {});
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        integrations,
        loading,
        refreshAuth,
        login,
        register,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
