import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { AuthUser } from '@liuguang/shared';
import type { UserProfile } from '../types';

const GUEST_PROFILE_KEY = 'liuguang:guest-profile-backup';

export function useCloudProfile(
  user: AuthUser | null,
  ready: boolean,
  setProfile: Dispatch<SetStateAction<UserProfile>>,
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
        if (backup) setProfile(JSON.parse(backup) as UserProfile);
      } catch {
        // Keep the current local profile if the backup is malformed.
      }
    }
    previousUserId.current = nextId;
  }, [ready, user, setProfile]);
}
