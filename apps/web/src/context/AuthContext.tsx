import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthSession, AuthUser } from '@liuguang/shared';
import { api, tokenStore } from '../lib/api';

interface AuthProviders {
  web: boolean;
  mini: boolean;
  devLogin: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  initializing: boolean;
  authOpen: boolean;
  membershipOpen: boolean;
  providers: AuthProviders;
  openAuth: () => void;
  closeAuth: () => void;
  openMembership: () => void;
  closeMembership: () => void;
  completeLogin: (session: AuthSession) => void;
  updateUser: (user: AuthUser) => void;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  notify: (message: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const CACHED_USER_KEY = 'liuguang:cached-user';

function readCachedUser(): AuthUser | null {
  try {
    const value = JSON.parse(localStorage.getItem(CACHED_USER_KEY) || 'null') as AuthUser | null;
    return value && typeof value.id === 'string' && value.membership ? value : null;
  } catch {
    return null;
  }
}

function cacheUser(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(CACHED_USER_KEY);
  } catch { /* storage can be unavailable */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => tokenStore.refresh ? readCachedUser() : null);
  const [initializing, setInitializing] = useState(Boolean(tokenStore.refresh));
  const [authOpen, setAuthOpen] = useState(false);
  const [membershipOpen, setMembershipOpen] = useState(false);
  const [providers, setProviders] = useState<AuthProviders>({ web: false, mini: false, devLogin: false });

  const notify = useCallback((message: string) => {
    window.dispatchEvent(new CustomEvent('liuguang:toast', { detail: message }));
  }, []);

  useEffect(() => {
    let active = true;
    api.providers().then((result) => {
      if (active) setProviders(result);
    }).catch(() => { /* The form remains available when the API is offline. */ });
    if (tokenStore.refresh) {
      api.me().then((current) => {
        if (active) {
          setUser(current);
          cacheUser(current);
        }
      }).catch(() => {
        // Network errors preserve tokens and the last cached identity for offline mode.
        if (!tokenStore.refresh && active) {
          setUser(null);
          cacheUser(null);
        }
      }).finally(() => { if (active) setInitializing(false); });
    } else {
      cacheUser(null);
    }
    const expired = () => {
      setUser(null);
      cacheUser(null);
      notify('登录已过期，请重新登录');
    };
    window.addEventListener('liuguang:auth-expired', expired);
    return () => {
      active = false;
      window.removeEventListener('liuguang:auth-expired', expired);
    };
  }, [notify]);

  const openAuth = useCallback(() => setAuthOpen(true), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const openMembership = useCallback(() => setMembershipOpen(true), []);
  const closeMembership = useCallback(() => setMembershipOpen(false), []);

  const completeLogin = useCallback((session: AuthSession) => {
    tokenStore.save(session);
    setUser(session.user);
    cacheUser(session.user);
    setAuthOpen(false);
    notify(session.user.membership.active && session.user.membership.plan === 'PRO'
      ? `登录成功，${session.user.membership.plan === 'PRO' ? 'PRO 权益已生效' : '欢迎回来'}`
      : '登录成功，云端权益已开启');
  }, [notify]);

  const updateUser = useCallback((next: AuthUser) => {
    setUser(next);
    cacheUser(next);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!tokenStore.refresh) return;
    const current = await api.me();
    setUser(current);
    cacheUser(current);
  }, []);

  const signOut = useCallback(async () => {
    await api.logout();
    setUser(null);
    cacheUser(null);
    notify('已退出登录，本地内容仍会保留');
  }, [notify]);

  const value = useMemo(() => ({
    user,
    initializing,
    authOpen,
    membershipOpen,
    providers,
    openAuth,
    closeAuth,
    openMembership,
    closeMembership,
    completeLogin,
    updateUser,
    refreshUser,
    signOut,
    notify,
  }), [
    user, initializing, authOpen, membershipOpen, providers,
    openAuth, closeAuth, openMembership, closeMembership,
    completeLogin, updateUser, refreshUser, signOut, notify,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
