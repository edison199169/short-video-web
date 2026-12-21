import {
  Bell,
  Bookmark,
  Compass,
  Clock3,
  Home,
  Radio,
  Crown,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { View } from '../types';

interface SidebarProps {
  view: View;
  open: boolean;
  unreadCount: number;
  userName: string;
  onNavigate: (view: View) => void;
  onClose: () => void;
}

const primaryItems = [
  { view: 'home' as const, label: '首页', icon: Home },
  { view: 'discover' as const, label: '发现', icon: Compass },
  { view: 'following' as const, label: '关注', icon: Radio },
];

const libraryItems = [
  { view: 'favorites' as const, label: '我的收藏', icon: Bookmark },
  { view: 'history' as const, label: '观看历史', icon: Clock3 },
  { view: 'notifications' as const, label: '消息通知', icon: Bell },
  { view: 'profile' as const, label: '个人主页', icon: UserRound },
];

export function Sidebar({ view, open, unreadCount, userName, onNavigate, onClose }: SidebarProps) {
  const { user, openMembership } = useAuth();
  const isPro = user?.membership.active && user.membership.plan === 'PRO';
  const navigate = (target: View) => {
    onNavigate(target);
    onClose();
  };

  return (
    <>
      {open && <button className="sidebar-scrim" onClick={onClose} aria-label="关闭导航" />}
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-head">
          <button className="sidebar-brand" onClick={() => navigate('home')} aria-label="流光首页">
            <img src="/media/logo.png" alt="" />
            <span className="brand-name">流光</span>
          </button>
          <button className="icon-button sidebar-close" onClick={onClose} aria-label="关闭导航"><X size={20} /></button>
        </div>
        <nav className="sidebar-nav" aria-label="主导航">
          <div className="nav-group">
            {primaryItems.map(({ view: target, label, icon: Icon }) => (
              <button
                key={target}
                className={`nav-item ${view === target ? 'active' : ''}`}
                onClick={() => navigate(target)}
                aria-current={view === target ? 'page' : undefined}
              >
                <Icon size={20} strokeWidth={view === target ? 2.3 : 1.8} />
                <span>{label}</span>
                {target === 'following' && <i className="nav-dot" />}
              </button>
            ))}
          </div>

          <div className="nav-divider" />
          <p className="nav-section-label">我的空间</p>
          <div className="nav-group">
            {libraryItems.map(({ view: target, label, icon: Icon }) => (
              <button
                key={target}
                className={`nav-item ${view === target ? 'active' : ''}`}
                onClick={() => navigate(target)}
                aria-current={view === target ? 'page' : undefined}
              >
                <Icon size={19} strokeWidth={view === target ? 2.3 : 1.8} />
                <span>{label}</span>
                {target === 'notifications' && unreadCount > 0 && (
                  <span className="nav-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </button>
            ))}
          </div>

          <div className="nav-divider" />
          <div className="sidebar-note membership-note">
            <span><Crown size={16} /> {isPro ? '流光 PRO' : '7 天 PRO 体验'}</span>
            <p>{isPro ? '云端同步已就绪，继续收藏每一份热爱。' : '登录同步收藏与历史，精彩内容跨设备继续。'}</p>
            <button onClick={openMembership}>{isPro ? '查看会员权益' : '了解会员权益'} <span>→</span></button>
          </div>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="sidebar-user-avatar">{userName.slice(0, 1)}</span>
            <div><strong>{user?.nickname || userName}</strong><small>{isPro ? 'PRO 会员' : user ? '免费账户' : '游客模式'}</small></div>
          </div>
          <a href={videoSourceUrl} target="_blank" rel="noreferrer">演示视频来自 Mixkit · 素材说明</a>
        </div>
      </aside>
    </>
  );
}

const videoSourceUrl = 'https://mixkit.co/free-stock-video/';
