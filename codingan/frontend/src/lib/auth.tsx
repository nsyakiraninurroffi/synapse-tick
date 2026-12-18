'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { api, TOKEN_KEY } from './api';
import type { Role, User } from './types';

interface Auth {
  user: User | null;
  ready: boolean;
  signIn: (session: { token: string; user: User }) => void;
  signOut: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export const homeFor: Record<Role, string> = {
  pengunjung: '/', organizer: '/organizer', staff: '/gate', vendor: '/booth', admin: '/admin',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return setReady(true);
    api<User>('/auth/me').then(setUser).catch(() => {}).finally(() => setReady(true));
  }, []);

  const signIn: Auth['signIn'] = ({ token, user: next }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(next);
  };
  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = '/';
  };

  return <AuthContext.Provider value={{ user, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus di dalam AuthProvider');
  return context;
}
