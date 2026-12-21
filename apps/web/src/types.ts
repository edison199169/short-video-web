export type View =
  | 'home'
  | 'discover'
  | 'following'
  | 'favorites'
  | 'history'
  | 'notifications'
  | 'profile';

export interface HistoryEntry {
  videoId: string;
  watchedAt: number;
}

export interface UserProfile {
  name: string;
  bio: string;
}

export interface AppNotification {
  id: string;
  type: 'update' | 'like' | 'system';
  title: string;
  content: string;
  time: string;
  videoId?: string;
}
