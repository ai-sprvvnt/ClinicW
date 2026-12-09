'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { SessionUser } from '@/hooks/use-session-user';

type SessionContextValue = {
  user: SessionUser | null;
  isLoading: boolean;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

type SessionProviderProps = {
  children: React.ReactNode;
  initialUser?: SessionUser | null;
};

export function SessionProvider({ children, initialUser = null }: SessionProviderProps) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [isLoading, setIsLoading] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadUser = useCallback(async (silent = false) => {
    if (!mountedRef.current) return;
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (!mountedRef.current) return;
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = await res.json();
      if (!mountedRef.current) return;
      setUser(data.user || null);
    } finally {
      if (mountedRef.current && !silent) setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) setIsLoading(true);
    await loadUser(options?.silent);
  }, [loadUser]);

  useEffect(() => {
    void loadUser(true);
  }, [loadUser]);

  const value = useMemo<SessionContextValue>(() => ({ user, isLoading, refresh }), [isLoading, refresh, user]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSessionContext must be used within SessionProvider.');
  }
  return ctx;
}
