import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bell,
  Bookmark,
  Clock3,
  Crown,
  LogIn,
  LogOut,
  Menu,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { formatCount, videos, type Video } from '../data/videos';
import { useAuth } from '../context/AuthContext';
import type { View } from '../types';

interface HeaderProps {
  query: string;
  unreadCount: number;
  userName: string;
  onSearch: (query: string) => void;
  onOpenVideo: (video: Video) => void;
  onNavigate: (view: View) => void;
  onOpenMenu: () => void;
}

export function Header({
  query,
  unreadCount,
  userName,
  onSearch,
  onOpenVideo,
  onNavigate,
  onOpenMenu,
}: HeaderProps) {
  const { user, openAuth, openMembership, signOut } = useAuth();
  const [value, setValue] = useState(query);
  const [focused, setFocused] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setValue(query), [query]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setFocused(false);
      if (!userRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFocused(false);
        setMenuOpen(false);
      }
      if (event.key === '/' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const normalized = value.trim().toLowerCase();
  const suggestions = normalized
    ? videos.filter((video) => `${video.title} ${video.author.name} ${video.tags.join(' ')} ${video.category}`.toLowerCase().includes(normalized)).slice(0, 5)
    : [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) {
      inputRef.current?.focus();
      return;
    }
    onSearch(value.trim());
    setFocused(false);
    setMobileSearch(false);
    inputRef.current?.blur();
  };

  const navigate = (target: View) => {
    onNavigate(target);
    setMenuOpen(false);
  };

  return (
    <header className="topbar">
      <button className="icon-button mobile-menu-button" onClick={onOpenMenu} aria-label="打开导航">
        <Menu size={22} />
      </button>
      <button className="mobile-brand" onClick={() => navigate('home')}>
        <img src="/media/logo.png" alt="" />
        <span>流光</span>
      </button>

      <div className={`header-search ${mobileSearch ? 'is-mobile-open' : ''}`} ref={searchRef}>
        <form className="search-form" onSubmit={submit} role="search">
          <Search size={18} className="search-icon" />
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => setFocused(true)}
            placeholder="搜索视频、创作者或话题"
            aria-label="搜索视频"
          />
          {value && (
            <button type="button" className="search-clear" onClick={() => { setValue(''); inputRef.current?.focus(); }} aria-label="清空搜索">
              <X size={15} />
            </button>
          )}
          <button type="submit" className="search-submit">搜索</button>
        </form>
        {focused && normalized && (
          <div className="search-popover">
            <div className="search-popover-label">相关视频</div>
            {suggestions.length ? suggestions.map((video) => (
              <button
                key={video.id}
                className="search-suggestion"
                onClick={() => {
                  onOpenVideo(video);
                  setFocused(false);
                  setMobileSearch(false);
                }}
              >
                <img src={video.poster} alt="" />
                <span><strong>{video.title}</strong><small>{video.author.name} · {formatCount(video.views)} 次观看</small></span>
                <Search size={15} />
              </button>
            )) : <p className="search-no-result">没有直接匹配，按回车查看完整搜索结果</p>}
            <button className="search-all-results" onMouseDown={(event) => event.preventDefault()} onClick={submit}>
              查看“{value.trim()}”的全部结果
            </button>
          </div>
        )}
      </div>

      <div className="header-actions">
        <button
          className="icon-button mobile-search-button"
          onClick={() => { setMobileSearch((open) => !open); inputRef.current?.focus(); }}
          aria-label="搜索"
        >
          <Search size={21} />
        </button>
        <button
          className="icon-button notification-button"
          onClick={() => navigate('notifications')}
          aria-label={`消息通知${unreadCount ? `，${unreadCount} 条未读` : ''}`}
          title="消息通知"
        >
          <Bell size={20} />
          {unreadCount > 0 && <span className="notification-dot">{unreadCount}</span>}
        </button>
        <span className="header-action-divider" />
        <div className="user-menu-wrap" ref={userRef}>
          <button className="header-user" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label="账户菜单">
            <span className="header-avatar">{user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : (user?.nickname || userName).slice(0, 1)}</span>
            <span>{user?.nickname || userName}</span>
            {user?.membership.active && user.membership.plan === 'PRO' && <Crown size={13} className="header-pro-icon" aria-label="PRO 会员" />}
          </button>
          {menuOpen && (
            <div className="user-popover">
              <div className="user-popover-head">
                <strong>{user?.nickname || userName} {user?.membership.active && user.membership.plan === 'PRO' && <span className="pro-badge">PRO</span>}</strong>
                <span>{user ? (user.email || user.phone || '微信账户') : '游客模式 · 数据保存在本机'}</span>
              </div>
              <button onClick={() => navigate('profile')}><UserRound size={17} />个人主页</button>
              <button onClick={() => navigate('favorites')}><Bookmark size={17} />我的收藏</button>
              <button onClick={() => navigate('history')}><Clock3 size={17} />观看历史</button>
              <button onClick={() => { openMembership(); setMenuOpen(false); }}><Crown size={17} />会员中心</button>
              <div className="user-popover-divider" />
              {user ? (
                <button onClick={() => { void signOut(); setMenuOpen(false); }}><LogOut size={17} />退出登录</button>
              ) : (
                <button className="login-menu-item" onClick={() => { openAuth(); setMenuOpen(false); }}><LogIn size={17} />登录 / 注册</button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
