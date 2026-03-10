import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types.ts';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>; // username instead of email
  logout: () => void;
  canEdit: boolean;
  canViewAnalytics: boolean;
  canComment: boolean;
  token: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // --- Persist login from localStorage ---
  useEffect(() => {
    const stored = localStorage.getItem('auth');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed.user);
        setToken(parsed.token);
      } catch (err) {
        console.error('Failed to parse stored auth', err);
      }
    }
  }, []);

  // --- Login ---
  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }), // send username instead of email
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }

      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('auth', JSON.stringify({ user: data.user, token: data.token }));
    } catch (err: any) {
      console.error('Login error:', err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // --- Logout ---
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('auth');
  };

  // --- Role helpers ---
  const canEdit = !!user && ['admin', 'editor', 'author'].includes(user.role);
  const canViewAnalytics = !!user && ['admin'].includes(user.role);
  const canComment = !!user && ['user', 'editor', 'author', 'admin'].includes(user.role);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, canEdit, canViewAnalytics, canComment }}>
      {children}
    </AuthContext.Provider>
  );
}

// --- Hook ---
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
