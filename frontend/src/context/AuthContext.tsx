import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiClient, getStoredToken, setStoredToken } from '../services/apiClient';
import type { AuthResponse } from '../types/api';

interface AuthContextValue {
  user: AuthResponse | null;
  isRestoring: boolean;
  isPatient: boolean;
  isDoctor: boolean;
  isBillingStaff: boolean;
  isAdmin: boolean;
  login: (identity: string, password: string) => Promise<AuthResponse>;
  logout: () => void;
}

const USER_STORAGE_KEY = 'apexcare_user_profile';

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthResponse | null {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthResponse) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthResponse | null>(() => readStoredUser());
  const [isRestoring, setIsRestoring] = useState<boolean>(() => Boolean(getStoredToken()));

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsRestoring(false);
      return;
    }

    let cancelled = false;
    apiClient
      .validateToken(token)
      .then((claims) => {
        if (cancelled) return;
        setUser((prev) => ({
          token,
          type: 'Bearer',
          userId: claims.userId,
          username: claims.username,
          name: claims.name,
          role: claims.role,
          email: prev?.email ?? claims.username,
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setStoredToken(null);
        sessionStorage.removeItem(USER_STORAGE_KEY);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsRestoring(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (identity: string, password: string) => {
    const response = await apiClient.login({ identity, password });
    setStoredToken(response.token);
    try {
      sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response));
    } catch {
      // Ignore storage failures
    }
    setUser(response);
    return response;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    try {
      sessionStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    setUser(null);
  }, []);

  const roleUpper = (user?.role ?? '').toUpperCase();

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isRestoring,
      isPatient: roleUpper.includes('PATIENT'),
      isDoctor: roleUpper.includes('DOCTOR'),
      isBillingStaff: roleUpper.includes('BILLING'),
      isAdmin: roleUpper.includes('ADMIN'),
      login,
      logout,
    }),
    [user, isRestoring, roleUpper, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
