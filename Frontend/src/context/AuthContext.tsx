import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService, type RegisterInput } from '@/services/authService';
import { isBackendConfigured, setUnauthorizedHandler, clearTokens } from '@/services/api';
import { getUser, saveUser, clearUser, type DemoUser } from '@/services/store';
import type { ApiResult, AuthUser } from '@/services/api';

type AuthState =
  | { mode: 'demo'; user: DemoUser }
  | { mode: 'live'; user: AuthUser };

interface AuthContextValue {
  user: AuthState | null;
  loading: boolean;
  demoMode: boolean;
  login: (email: string, password: string) => Promise<ApiResult<AuthUser>>;
  register: (input: RegisterInput) => Promise<ApiResult<AuthUser>>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthState | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on first load: prefer a live JWT session, fall back to demo.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isBackendConfigured() && localStorage.getItem('honeylens_access_token')) {
        const res = await authService.me();
        if (!cancelled && res.ok && res.data) {
          setUser({ mode: 'live', user: res.data });
          setLoading(false);
          return;
        }
        clearTokens();
      }
      const demo = getUser();
      if (!cancelled && demo) setUser({ mode: 'demo', user: demo });
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUnauthorized = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);
  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  const login = useCallback(async (email: string, password: string): Promise<ApiResult<AuthUser>> => {
    if (!isBackendConfigured()) {
      const demo: DemoUser = {
        name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        email,
        userType: 'Beekeeper',
        demo: true,
      };
      saveUser(demo);
      setUser({ mode: 'demo', user: demo });
      return { ok: true, demo: true, data: { id: 'demo', name: demo.name, email: demo.email, user_type: demo.userType } };
    }
    const res = await authService.login(email, password);
    if (res.ok && res.data) {
      const { access_token, refresh_token, user: u } = res.data;
      setTokens(access_token, refresh_token);
      setUser({ mode: 'live', user: u });
      return { ok: true, demo: false, data: u };
    }
    return res as ApiResult<AuthUser>;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<ApiResult<AuthUser>> => {
    if (!isBackendConfigured()) {
      const demo: DemoUser = { name: input.name, email: input.email, userType: input.userType, demo: true };
      saveUser(demo);
      setUser({ mode: 'demo', user: demo });
      return { ok: true, demo: true, data: { id: 'demo', name: input.name, email: input.email, user_type: input.userType } };
    }
    const res = await authService.register(input);
    if (res.ok && res.data) {
      const { access_token, refresh_token, user: u } = res.data;
      setTokens(access_token, refresh_token);
      setUser({ mode: 'live', user: u });
      return { ok: true, demo: false, data: u };
    }
    return res as ApiResult<AuthUser>;
  }, []);

  const logout = useCallback(() => {
    if (isBackendConfigured()) authService.logout();
    clearUser();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      demoMode: user?.mode === 'demo' || (!user && !isBackendConfigured()),
      login,
      register,
      logout,
    }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
