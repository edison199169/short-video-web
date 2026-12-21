import type { AuthSession, AuthUser, LibrarySnapshot, Membership } from '@liuguang/shared';

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/v1').replace(/\/$/, '');
const ACCESS_KEY = 'liuguang:access-token';
const REFRESH_KEY = 'liuguang:refresh-token';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const tokenStore = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  save(session: AuthSession) {
    localStorage.setItem(ACCESS_KEY, session.accessToken);
    localStorage.setItem(REFRESH_KEY, session.refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

function validationMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== 'object') return fallback;
  const body = payload as { message?: string | string[]; error?: string };
  if (Array.isArray(body.message)) return body.message[0] || fallback;
  return body.message || fallback;
}

let refreshPromise: Promise<AuthSession | null> | null = null;

async function rawRequest<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: init.signal || controller.signal,
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      throw new ApiError(
        validationMessage(payload, response.status >= 500 ? '服务暂时不可用，请稍后再试' : '请求未完成'),
        response.status,
        (payload as { code?: string } | null)?.code,
        payload,
      );
    }
    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('连接服务器超时，请检查后端服务是否启动', 0);
    }
    throw new ApiError('无法连接账户服务，当前仍可使用游客模式', 0);
  } finally {
    window.clearTimeout(timeout);
  }
}

async function refreshSession(): Promise<AuthSession | null> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) return null;
  if (!refreshPromise) {
    refreshPromise = rawRequest<AuthSession>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }).then((session) => {
      tokenStore.save(session);
      return session;
    }).catch((error: unknown) => {
      // A timeout/offline response must not erase a recoverable session.
      if (error instanceof ApiError && error.status > 0 && error.status < 500) {
        tokenStore.clear();
        return null;
      }
      throw error;
    }).finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  let token = tokenStore.access;
  try {
    return await rawRequest<T>(path, init, token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !retry) throw error;
    const session = await refreshSession();
    if (!session) {
      window.dispatchEvent(new CustomEvent('liuguang:auth-expired'));
      throw error;
    }
    token = session.accessToken;
    return rawRequest<T>(path, init, token);
  }
}

export const api = {
  providers: () => rawRequest<{ web: boolean; mini: boolean; devLogin: boolean }>('/auth/providers'),
  sendCode: (channel: 'email' | 'phone', target: string) => rawRequest<{ devCode?: string; retryAfter: number }>(
    '/auth/verification-code',
    { method: 'POST', body: JSON.stringify({ channel, ...(channel === 'email' ? { email: target } : { phone: target }) }) },
  ),
  loginCode: (channel: 'email' | 'phone', target: string, code: string, acceptTerms: boolean) => rawRequest<AuthSession>(
    '/auth/login/code',
    {
      method: 'POST',
      body: JSON.stringify({ channel, code, acceptTerms, ...(channel === 'email' ? { email: target } : { phone: target }) }),
    },
  ),
  loginPassword: (email: string, password: string) => rawRequest<AuthSession>('/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  }),
  register: (email: string, password: string, nickname: string, acceptTerms: boolean) => rawRequest<AuthSession>('/auth/register', {
    method: 'POST', body: JSON.stringify({ email, password, nickname: nickname || undefined, acceptTerms }),
  }),
  devWechat: () => rawRequest<AuthSession>('/auth/wechat/dev', { method: 'POST' }),
  wechatAuthorize: (redirectUri: string) => rawRequest<{ url: string }>(
    `/auth/wechat/authorize?redirectUri=${encodeURIComponent(redirectUri)}`,
  ),
  logout: async () => {
    const refreshToken = tokenStore.refresh;
    if (refreshToken) {
      try { await rawRequest('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }); } catch { /* local logout still works */ }
    }
    tokenStore.clear();
  },
  me: () => apiRequest<AuthUser>('/users/me'),
  updateMe: (profile: { nickname?: string; bio?: string; avatarUrl?: string }) => apiRequest<AuthUser>('/users/me', {
    method: 'PATCH', body: JSON.stringify(profile),
  }),
  membership: () => apiRequest<Membership>('/memberships/me'),
  plans: () => rawRequest<Array<{ id: string; name: string; price: number | null; benefits: import('@liuguang/shared').MembershipBenefit[]; purchasable: boolean }>>('/memberships/plans'),
  library: () => apiRequest<LibrarySnapshot>('/library'),
  syncLibrary: (snapshot: LibrarySnapshot) => apiRequest<LibrarySnapshot>('/library', {
    method: 'PUT', body: JSON.stringify(snapshot),
  }),
};
