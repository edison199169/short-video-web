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

export interface MembershipBenefit {
  id: string;
  title: string;
  description: string;
}

export const MEMBERSHIP_BENEFITS: Record<MembershipPlan, MembershipBenefit[]> = {
  FREE: [
    { id: 'browse', title: '浏览全部公开视频', description: '发现生活、美食、旅行与科技内容' },
    { id: 'interact', title: '点赞、收藏与关注', description: '打造属于你的精选内容清单' },
    { id: 'local-history', title: '观看历史本地保存', description: '当前浏览器内保留观看足迹' },
  ],
  PRO: [
    { id: 'all-free', title: '包含免费版全部权益', description: '完整保留浏览与互动体验' },
    { id: 'cloud-library', title: '云端同步收藏、关注与历史', description: '登录账户即可安全备份个人内容' },
    { id: 'resume', title: '跨设备继续观看', description: '自动记录播放位置，随时接着看' },
    { id: 'badge', title: '专属 PRO 会员标识', description: '个人主页与账户菜单展示皇冠标识' },
    { id: 'early', title: '新功能优先体验', description: '高清画质与会员内容正在规划中' },
  ],
};
