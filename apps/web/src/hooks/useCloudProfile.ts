import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { AuthUser } from '@liuguang/shared';
import { api } from '../lib/api';
import type { UserProfile } from '../types';

const GUEST_PROFILE_KEY = 'liuguang:guest-profile-backup';
const LOCAL_PROFILE_KEY = 'liuguang:profile';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: '流光用户',
  bio: '在平凡的日常里，收集微光与浪漫。',
};

function readGuestProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<UserProfile>;
    if (typeof value.name !== 'string' || typeof value.bio !== 'string') return null;
    return { name: value.name, bio: value.bio };
  } catch {
    return null;
  }
}

export function useCloudProfile(
  user: AuthUser | null,
  ready: boolean,
  setProfile: Dispatch<SetStateAction<UserProfile>>,
  fallbackProfile: UserProfile = DEFAULT_USER_PROFILE,
  onUserUpdated?: (user: AuthUser) => void,
) {
  const previousUserId = useRef<string | null>(null);
  const initialized = useRef(false);
  const updateUserRef = useRef(onUserUpdated);
  updateUserRef.current = onUserUpdated;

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
      const guestProfile = readGuestProfile();
      if (guestProfile) {
        try { sessionStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(guestProfile)); } catch { /* optional backup */ }
      }

      // Restoring an existing session and direct account switching must replace
      // local state. Only an actual guest -> user transition merges guest edits.
      const isGuestLogin = !previousUserId.current;
      const merged = { name: user.nickname, bio: user.bio };
      let shouldMerge = false;
      if (isGuestLogin && guestProfile) {
        const hasGuestBio = guestProfile.bio.trim() !== fallbackProfile.bio;
        const hasDefaultCloudBio = !user.bio || user.bio === fallbackProfile.bio;
        if (hasGuestBio && hasDefaultCloudBio) {
          merged.bio = guestProfile.bio;
          shouldMerge = true;
        }
        const isGeneratedNickname = /^流光用户\d{4}$/.test(user.nickname);
        const hasGuestNickname = guestProfile.name.trim() !== fallbackProfile.name;
        if (hasGuestNickname && isGeneratedNickname) {
          merged.name = guestProfile.name;
          shouldMerge = true;
        }
      }
      setProfile(merged);
      previousUserId.current = nextId;

      if (shouldMerge) {
        api.updateMe({ nickname: merged.name, bio: merged.bio }).then((updated) => {
          // Do not apply a late response after signing out or switching accounts.
          if (previousUserId.current === updated.id) updateUserRef.current?.(updated);
        }).catch(() => {
          // The merged profile remains visible locally; the next explicit save retries.
        });
      }
      return;
    }

    try {
      const backup = sessionStorage.getItem(GUEST_PROFILE_KEY);
      setProfile(backup ? JSON.parse(backup) as UserProfile : fallbackProfile);
    } catch {
      setProfile(fallbackProfile);
    }
    previousUserId.current = nextId;
  }, [ready, user, setProfile, fallbackProfile]);
}
