import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, driverApi } from '@/services/api';
import { ApiError, setAuthToken } from '@/services/http';
import { storage } from '@/services/storage';
import { errorMessage } from '@/utils/format';
import type { Session } from '@/types';

interface AuthValue {
  session: Session | null;
  loading: boolean;
  error: string;
  signIn: (mode: 'login' | 'register', body: Record<string, string>) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Connexion automatique avec le jeton enregistré sur le téléphone
  const refresh = useCallback(async () => {
    setError('');
    try {
      const token = await storage.getToken();
      setAuthToken(token);
      setSession(token ? await authApi.me() : null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await storage.clear();
        setAuthToken(null);
        setSession(null);
      } else setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const signIn = useCallback<AuthValue['signIn']>(async (mode, body) => {
    const { token } = await authApi[mode](body);
    await storage.setToken(token);
    setAuthToken(token);
    setSession(await authApi.me());
  }, []);

  const signOut = useCallback(async () => {
    if (session?.user.role === 'driver') await driverApi.setOnline(false).catch(() => {});
    await storage.clear();
    setAuthToken(null);
    setSession(null);
  }, [session]);

  const value = useMemo(() => ({ session, loading, error, signIn, signOut, refresh }), [session, loading, error, signIn, signOut, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return value;
}
