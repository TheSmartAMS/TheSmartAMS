import type { Role } from '@/types';

export interface AuthUser {
  id: string;
  username: string;
  role: Role;
  name: string;
  email: string;
  phone?: string;
  linkedStudentRegNo?: string;
  departmentCode?: string;
  avatarColor?: string;
}

export interface TokenBundle {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: AuthUser;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${normalized}` : normalized;
}

const ACCESS_KEY = 'smartams_access_token';
const REFRESH_KEY = 'smartams_refresh_token';
const USER_KEY = 'smartams_user_profile';
const REMEMBER_KEY = 'smartams_remember_me';

function activeStorage(): Storage {
  if (localStorage.getItem(REMEMBER_KEY) === 'false') {
    return sessionStorage;
  }
  return localStorage;
}

export function getStoredTokens(): { accessToken: string | null; refreshToken: string | null; user: AuthUser | null } {
  const accessToken = localStorage.getItem(ACCESS_KEY) || sessionStorage.getItem(ACCESS_KEY);
  const refreshToken = localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY);
  const rawUser = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  let user: AuthUser | null = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser);
    } catch {
      user = null;
    }
  }
  return { accessToken, refreshToken, user };
}

export function saveTokens(bundle: TokenBundle, rememberMe = true): void {
  clearTokens();
  localStorage.setItem(REMEMBER_KEY, rememberMe ? 'true' : 'false');
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(ACCESS_KEY, bundle.accessToken);
  storage.setItem(REFRESH_KEY, bundle.refreshToken);
  storage.setItem(USER_KEY, JSON.stringify(bundle.user));
}

export function clearTokens(): void {
  for (const s of [localStorage, sessionStorage]) {
    s.removeItem(ACCESS_KEY);
    s.removeItem(REFRESH_KEY);
    s.removeItem(USER_KEY);
  }
  // Remove legacy insecure auth keys if present
  localStorage.removeItem('smartams_auth_v1');
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) return null;
    try {
      const res = await fetch(apiUrl('/api/v1/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearTokens();
        return null;
      }
      const data: TokenBundle = await res.json();
      const remember = activeStorage() === localStorage;
      saveTokens(data, remember);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const { accessToken } = getStoredTokens();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(apiUrl(path), { ...options, headers });

  if (res.status === 401 && retry && !path.startsWith('/api/v1/auth/')) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      // ignore non-json body
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function apiDownload(path: string, fallbackFilename: string, retry = true): Promise<void> {
  const { accessToken } = getStoredTokens();
  const headers = new Headers();
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  const res = await fetch(apiUrl(path), { headers });
  if (res.status === 401 && retry) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiDownload(path, fallbackFilename, false);
    }
  }
  if (!res.ok) {
    let detail = `Download failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      // ignore non-json error
    }
    throw new ApiError(res.status, detail);
  }
  const blob = await res.blob();
  const disp = res.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
