import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, driverApi, type AuthResult, type AuthSession } from '@/services/api';
import { ApiError, setAuthToken } from '@/services/http';
import { storage } from '@/services/storage';
import { errorMessage } from '@/utils/format';
import type { Session } from '@/types';

interface AuthValue {
  session: Session | null;
  loading: boolean;
  error: string;
  /** Renvoie { needsVerification, email } si l'e-mail doit être vérifié par OTP */
  signIn: (mode: 'login' | 'register', body: Record<string, string>) => Promise<AuthResult>;
  /** Enregistre le jeton reçu (après OTP, reset ou changement de mot de passe) et charge le profil */
  setSession: (auth: AuthSession) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Connexion automatique avec le jeton enregistré sur le téléphone
  const refresh = useCallback(async () => {
    setError('');
    try {
      const token = await storage.getToken();
      setAuthToken(token);
      setSessionState(token ? await authApi.me() : null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await storage.clear();
        setAuthToken(null);
        setSessionState(null);
      } else setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const setSession = useCallback<AuthValue['setSession']>(async ({ token }) => {
    await storage.setToken(token);
    setAuthToken(token);
    setSessionState(await authApi.me());
  }, []);

  const signIn = useCallback<AuthValue['signIn']>(async (mode, body) => {
    const res = await authApi[mode](body);
    if (!('needsVerification' in res)) await setSession(res);
    return res;
  }, [setSession]);

  const signOut = useCallback(async () => {
    if (session?.user.role === 'driver') await driverApi.setOnline(false).catch(() => {});
    // Ce téléphone ne doit plus recevoir les notifications de ce compte
    await authApi.savePushToken('').catch(() => {});
    await storage.clear();
    setAuthToken(null);
    setSessionState(null);
  }, [session]);

  const value = useMemo(
    () => ({ session, loading, error, signIn, setSession, signOut, refresh }),
    [session, loading, error, signIn, setSession, signOut, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return value;
}