import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [userId, setUserId] = useState(null);
  const [role, setRole] = useState(null);

  useEffect(() => {
    (async () => {
      const t = await AsyncStorage.getItem('token');
      const u = await AsyncStorage.getItem('userId');
      const r = await AsyncStorage.getItem('role');
      if (t) setToken(t);
      if (u) setUserId(u);
      if (r) setRole(r);
    })();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await fetch('https://your-backend-url.com/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `username=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
      });
      if (!res.ok) throw new Error('Login failed');
      const data = await res.json();
      await AsyncStorage.setItem('token', data.access_token);
      setToken(data.access_token);
      const payload = JSON.parse(atob(data.access_token.split('.')[1]));
      await AsyncStorage.setItem('userId', String(payload.user_id));
      setUserId(payload.user_id);
      if (payload.role) {
        await AsyncStorage.setItem('role', payload.role);
        setRole(payload.role);
      }
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('userId');
    await AsyncStorage.removeItem('role');
    setToken(null);
    setUserId(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ token, userId, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
