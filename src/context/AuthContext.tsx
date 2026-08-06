import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Role } from '@/types';
import { login as doLogin, logout as doLogout, getCurrentUser } from '@/lib/store';

interface AuthUser {
  id: string;
  username: string;
  role: Role;
  name: string;
  email: string;
  linkedStudentRegNo?: string;
  departmentCode?: string;
  avatarColor?: string;
}

interface AuthCtx {
  user: AuthUser | null;
  login: (username: string, password: string) => AuthUser | null;
  logout: () => void;
  loading: boolean;
}

const Ctx = createContext<AuthCtx>({ user: null, login: () => null, logout: () => {}, loading: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getCurrentUser();
    if (u) setUser(u);
    setLoading(false);
  }, []);

  const login = (username: string, password: string): AuthUser | null => {
    const u = doLogin(username, password);
    if (u) {
      const authUser: AuthUser = { id: u.id, username: u.username, role: u.role, name: u.name, email: u.email, linkedStudentRegNo: u.linkedStudentRegNo, departmentCode: u.departmentCode, avatarColor: u.avatarColor };
      setUser(authUser);
      return authUser;
    }
    return null;
  };

  const logout = () => {
    doLogout();
    setUser(null);
  };

  return <Ctx.Provider value={{ user, login, logout, loading }}>{children}</Ctx.Provider>;
}

export function useAuth() { return useContext(Ctx); }
