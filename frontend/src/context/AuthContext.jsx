import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('org_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setOrganization(res.data))
      .catch(() => {
        localStorage.removeItem('org_token');
        setOrganization(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = (token, org) => {
    localStorage.setItem('org_token', token);
    setOrganization(org);
  };

  const logout = () => {
    localStorage.removeItem('org_token');
    setOrganization(null);
  };

  const refreshProfile = async () => {
    const res = await api.get('/auth/me');
    setOrganization(res.data);
    return res.data;
  };

  return (
    <AuthContext.Provider value={{ organization, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
