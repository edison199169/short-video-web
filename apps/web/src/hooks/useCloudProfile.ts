import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { AuthUser } from '@liuguang/shared';
import type { UserProfile } from '../types';

const GUEST_PROFILE_KEY = 'liuguang:guest-profile-backup';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '流光用户',
  bio: '在平凡的日常里，收集微光与浪漫。',
};

export function useCloudProfile(
  user: AuthUser | null,
  ready: boolean,
  setProfile: Dispatch<SetStateAction<UserProfile>>,
  fallbackProfile: UserProfile = DEFAULT_USER_PROFILE,
) {
  const previousUserId = useRef<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!ready) return;
    const nextId = user?.id || null;
    if (!initialized.current) {
      initialized.current = true;
      previousUserId.current = nextId;
      if (user) setProfile({ name: user.nickname, bio: user.bio });
      return;
    }
    if (previousUserId.current === nextId) return;

    if (user) {
      if (!previousUserId.current) {
        try {
          const current = localStorage.getItem('liuguang:profile');
          if (current) sessionStorage.setItem(GUEST_PROFILE_KEY, current);
        } catch { /* optional guest backup */ }
      }
      setProfile({ name: user.nickname, bio: user.bio });
    } else {
      try {
        const backup = sessionStorage.getItem(GUEST_PROFILE_KEY);
        setProfile(backup ? JSON.parse(backup) as UserProfile : fallbackProfile);
      } catch {
        setProfile(fallbackProfile);
      }
    }
    previousUserId.current = nextId;
  }, [ready, user, setProfile]);
}
