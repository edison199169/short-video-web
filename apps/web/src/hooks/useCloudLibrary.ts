import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { AuthUser, LibrarySnapshot } from '@liuguang/shared';
import { api } from '../lib/api';
import type { HistoryEntry } from '../types';

interface CloudLibraryInput {
  user: AuthUser | null;
  ready: boolean;
  likedIds: string[];
  favoriteIds: string[];
  followingNames: string[];
  history: HistoryEntry[];
  setLikedIds: Dispatch<SetStateAction<string[]>>;
  setFavoriteIds: Dispatch<SetStateAction<string[]>>;
  setFollowingNames: Dispatch<SetStateAction<string[]>>;
  setHistory: Dispatch<SetStateAction<HistoryEntry[]>>;
}

export type CloudSyncState = 'local' | 'loading' | 'synced' | 'saving' | 'offline';

const GUEST_BACKUP_KEY = 'liuguang:guest-library-backup';

function unique(values: string[]) {
  return [...new Set(values)];
}

function mergeHistory(local: HistoryEntry[], remote: LibrarySnapshot['history']): HistoryEntry[] {
  const merged = new Map<string, HistoryEntry>();
  for (const entry of [...local, ...remote]) {
    const previous = merged.get(entry.videoId);
    if (!previous || previous.watchedAt < entry.watchedAt) {
      merged.set(entry.videoId, {
        videoId: entry.videoId,
        watchedAt: entry.watchedAt,
        progress: Math.max(previous?.progress || 0, entry.progress || 0),
      });
    } else if (previous) {
      previous.progress = Math.max(previous.progress || 0, entry.progress || 0);
    }
  }
  return [...merged.values()].sort((a, b) => b.watchedAt - a.watchedAt).slice(0, 100);
}

export function useCloudLibrary(input: CloudLibraryInput) {
  const {
    user, ready, likedIds, favoriteIds, followingNames, history,
    setLikedIds, setFavoriteIds, setFollowingNames, setHistory,
  } = input;
  const [status, setStatus] = useState<CloudSyncState>(user ? 'loading' : 'local');
  const [hydrated, setHydrated] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const loadedOnce = useRef(false);
  const previousUserId = useRef<string | null>(null);
  const initialized = useRef(false);
  const canPush = useRef(false);
  const generation = useRef(0);
  const current = useRef({ likedIds, favoriteIds, followingNames, history });
  current.current = { likedIds, favoriteIds, followingNames, history };

  const snapshot = useCallback((): LibrarySnapshot => ({
    likedIds: current.current.likedIds,
    favoriteIds: current.current.favoriteIds,
    followingNames: current.current.followingNames,
    history: current.current.history.map((entry) => ({
      videoId: entry.videoId,
      watchedAt: entry.watchedAt,
      progress: Math.round(entry.progress || 0),
    })),
  }), []);

  const restoreGuestLibrary = useCallback(() => {
    try {
      const raw = sessionStorage.getItem(GUEST_BACKUP_KEY);
      if (!raw) {
        setLikedIds([]);
        setFavoriteIds([]);
        setFollowingNames([]);
        setHistory([]);
        return;
      }
      const backup = JSON.parse(raw) as LibrarySnapshot;
      setLikedIds(backup.likedIds || []);
      setFavoriteIds(backup.favoriteIds || []);
      setFollowingNames(backup.followingNames || []);
      setHistory((backup.history || []).map((entry) => ({ ...entry })));
    } catch {
      setLikedIds([]);
      setFavoriteIds([]);
      setFollowingNames([]);
      setHistory([]);
    }
  }, [setLikedIds, setFavoriteIds, setFollowingNames, setHistory]);

  const load = useCallback(async (mergeLocal: boolean) => {
    if (!user) return;
    const requestGeneration = ++generation.current;
    canPush.current = false;
    setStatus('loading');
    try {
      const remote = await api.library();
      if (requestGeneration !== generation.current) return;
      const local = snapshot();
      setLikedIds(mergeLocal ? unique([...local.likedIds, ...remote.likedIds]) : remote.likedIds);
      setFavoriteIds(mergeLocal ? unique([...local.favoriteIds, ...remote.favoriteIds]) : remote.favoriteIds);
      setFollowingNames(mergeLocal ? unique([...local.followingNames, ...remote.followingNames]) : remote.followingNames);
      setHistory(mergeLocal
        ? mergeHistory(local.history, remote.history)
        : remote.history.map((entry) => ({ ...entry })));
      canPush.current = true;
      loadedOnce.current = true;
      setStatus('synced');
      setLastSyncedAt(Date.now());
    } catch {
      if (requestGeneration !== generation.current) return;
      canPush.current = false;
      setStatus('offline');
    } finally {
      if (requestGeneration === generation.current) setHydrated(true);
    }
  }, [user, snapshot, setLikedIds, setFavoriteIds, setFollowingNames, setHistory]);

  useEffect(() => {
    if (!ready) return;
    const nextId = user?.id || null;
    const previousId = previousUserId.current;
    if (!initialized.current) {
      initialized.current = true;
      previousUserId.current = nextId;
      if (nextId) {
        setHydrated(false);
        // A restored session replaces local cache with the authoritative remote library.
        void load(false);
      } else {
        setHydrated(true);
      }
      return;
    }
    if (previousId === nextId) return;

    if (nextId) {
      loadedOnce.current = false;
      // A login from guest mode merges the current guest library exactly once.
      if (!previousId) {
        try { sessionStorage.setItem(GUEST_BACKUP_KEY, JSON.stringify(snapshot())); } catch { /* storage can be unavailable */ }
        setHydrated(false);
        void load(true);
      } else {
        // Direct account switching must never merge the previous account into the new one.
        setHydrated(false);
        setLikedIds([]);
        setFavoriteIds([]);
        setFollowingNames([]);
        setHistory([]);
        void load(false);
      }
    } else {
      generation.current += 1;
      canPush.current = false;
      restoreGuestLibrary();
      loadedOnce.current = false;
      setHydrated(true);
      setStatus('local');
    }
    previousUserId.current = nextId;
  }, [ready, user?.id, load, snapshot, restoreGuestLibrary, setLikedIds, setFavoriteIds, setFollowingNames, setHistory]);

  useEffect(() => {
    if (!user || !ready || !canPush.current) return;
    setStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        const remote = await api.syncLibrary(snapshot());
        if (!canPush.current) return;
        setLastSyncedAt(Date.now());
        setStatus('synced');
        // Normalize server-trimmed IDs and history after the first successful replacement.
        if (remote.history.length !== current.current.history.length) {
          setHistory(remote.history.map((entry) => ({ ...entry })));
        }
      } catch {
        if (canPush.current) setStatus('offline');
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [user, ready, likedIds, favoriteIds, followingNames, history, snapshot, setHistory, retryVersion]);

  const retry = useCallback(async () => {
    if (loadedOnce.current) {
      // After a successful initial load, retry the latest snapshot instead of
      // merging stale remote rows and resurrecting intentional deletions.
      canPush.current = true;
      setStatus('saving');
      setRetryVersion((version) => version + 1);
      return;
    }
    await load(true);
  }, [load]);

  return { status, lastSyncedAt, retry, ready: ready && hydrated };
}
