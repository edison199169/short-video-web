export type MembershipPlan = 'FREE' | 'PRO';
export type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELED';

export interface Membership {
  plan: MembershipPlan;
  status: MembershipStatus;
  startedAt: string;
  expiresAt: string | null;
  active: boolean;
  trial: boolean;
}

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  nickname: string;
  avatarUrl: string | null;
  bio: string;
  role: 'USER' | 'ADMIN';
  wechatBound: boolean;
  createdAt: string;
  membership: Membership;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
  devCode?: string;
}

export interface LibrarySnapshot {
  likedIds: string[];
  favoriteIds: string[];
  followingNames: string[];
  history: Array<{ videoId: string; watchedAt: number; progress?: number }>;
}

export const MEMBERSHIP_BENEFITS = {
  FREE: ['浏览全部公开视频', '点赞、收藏与关注', '观看历史本地保存'],
  PRO: ['包含免费版全部权益', '云端同步收藏、关注与历史', '跨设备继续观看', '专属 PRO 会员标识', '后续高清画质与会员内容优先体验'],
} as const;
