import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Role } from '@/types';
import {
  apiRequest,
  clearTokens,
  getStoredTokens,
  saveTokens,
  type AuthUser,
  type TokenBundle,
} from '@/lib/api';
import { hydrateFromBackend, resetStoreCache } from '@/lib/store';

export type { AuthUser };

export interface LoginResult {
  user: AuthUser | null;
  error?: string;
}

interface AuthCtx {
  user: AuthUser | null;
  login: (username: string, password: string, role?: string, rememberMe?: boolean) => Promise<LoginResult>;
  loginStudent: (registrationNumber: string, password: string, rememberMe?: boolean) => Promise<LoginResult>;
  logout: () => Promise<void>;
  loading: boolean;
}

// Canonical RBAC role groups aligned with FastAPI backend dependencies
export const EXEC_ROLES: Role[] = ['super_admin', 'admin', 'chairman', 'principal', 'vice_principal', 'dean'];
export const ADMINISTRATION_ROLES: Role[] = [...EXEC_ROLES];
export const ACADEMIC_STAFF_ROLES: Role[] = [...EXEC_ROLES, 'hod', 'faculty', 'class_advisor'];
export const PLACEMENT_ROLES: Role[] = [...EXEC_ROLES, 'hr_placement', 'placement_coordinator'];
export const LIBRARY_ROLES: Role[] = [...EXEC_ROLES, 'librarian'];
export const HOSTEL_ROLES: Role[] = [...EXEC_ROLES, 'hostel_warden'];
export const TRANSPORT_ROLES: Role[] = [...EXEC_ROLES, 'transport_manager'];
export const FEE_ROLES: Role[] = [...EXEC_ROLES, 'accountant'];
export const SCANNER_ROLES: Role[] = [
  ...EXEC_ROLES,
  'security',
  'faculty',
  'librarian',
  'hostel_warden',
  'transport_manager',
  'hr_placement',
];

const Ctx = createContext<AuthCtx>({
  user: null,
  login: async () => ({ user: null }),
  loginStudent: async () => ({ user: null }),
  logout: async () => {},
  loading: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const { accessToken, refreshToken } = getStoredTokens();
      if (!accessToken && !refreshToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const me = await apiRequest<AuthUser>('/api/v1/auth/me');
        await hydrateFromBackend();
        if (active) setUser(me);
      } catch {
        clearTokens();
        resetStoreCache();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (
    username: string,
    password: string,
    role?: string,
    rememberMe = true,
  ): Promise<LoginResult> => {
    try {
      const bundle = await apiRequest<TokenBundle>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password, role: role || null }),
      });
      saveTokens(bundle, rememberMe);
      await hydrateFromBackend();
      setUser(bundle.user);
      return { user: bundle.user };
    } catch (err: any) {
      return { user: null, error: err?.message || 'Unable to sign in.' };
    }
  };

  const loginStudent = async (
    registrationNumber: string,
    password: string,
    rememberMe = true,
  ): Promise<LoginResult> => {
    try {
      const bundle = await apiRequest<TokenBundle>('/api/v1/auth/student-login', {
        method: 'POST',
        body: JSON.stringify({ registrationNumber, password }),
      });
      saveTokens(bundle, rememberMe);
      await hydrateFromBackend();
      setUser(bundle.user);
      return { user: bundle.user };
    } catch (err: any) {
      return { user: null, error: err?.message || 'Invalid registration number or password.' };
    }
  };

  const logout = async () => {
    const { refreshToken } = getStoredTokens();
    if (refreshToken) {
      try {
        await apiRequest('/api/v1/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // ignore network errors on logout
      }
    }
    clearTokens();
    resetStoreCache();
    setUser(null);
  };

  return <Ctx.Provider value={{ user, login, loginStudent, logout, loading }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  return useContext(Ctx);
}
