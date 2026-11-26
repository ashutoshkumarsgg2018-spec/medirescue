import React from "react";
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    }
  }

  async function register(formData) {
    const data = await apiRequest('/auth/register', {
      method: 'POST', body: JSON.stringify(formData)
    });
    setUser(data.user);
    return data.user;
  }

  async function login(credentials) {
    const data = await apiRequest('/auth/login', {
      method: 'POST', body: JSON.stringify(credentials)
    });
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try { await apiRequest('/auth/logout', { method: 'POST' }); }
    finally { setUser(null); }
  }

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({ user, loading, register, login, logout, refreshUser }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
