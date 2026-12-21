import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { Header } from './components/Header';
import { MembershipModal } from './components/MembershipModal';
import { MobileNav } from './components/MobileNav';
import { Sidebar } from './components/Sidebar';
import { WatchModal } from './components/WatchModal';
import { notifications } from './data/notifications';
import { videos, type Comment, type Video } from './data/videos';
import { useCloudLibrary } from './hooks/useCloudLibrary';
import { DEFAULT_USER_PROFILE, useCloudProfile } from './hooks/useCloudProfile';
import { useLocalStorage } from './hooks/useLocalStorage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api } from './lib/api';
import { DiscoverPage } from './pages/DiscoverPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { FollowingPage } from './pages/FollowingPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import type { HistoryEntry, UserProfile, View } from './types';

const validViews: View[] = ['home', 'discover', 'following', 'favorites', 'history', 'notifications', 'profile'];

const initialComments = videos.reduce<Record<string, Comment[]>>((result, video) => {
  result[video.id] = video.comments;
  return result;
}, {});

const initialProfile: UserProfile = DEFAULT_USER_PROFILE;

function viewFromHash(): View {
  const candidate = window.location.hash.replace(/^#\/?/, '') as View;
  return validViews.includes(candidate) ? candidate : 'home';
}

function videoFromUrl(): string | null {
  const id = new URLSearchParams(window.location.search).get('v');
  return id && videos.some((video) => video.id === id) ? id : null;
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the selection-based copy for non-secure preview hosts.
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  return copied;
}

function AppContent() {
  const { user, initializing, updateUser } = useAuth();
  const [view, setView] = useState<View>(viewFromHash);
  const [query, setQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(videoFromUrl);
  const [notificationFilter, setNotificationFilter] = useState<'all' | 'unread'>('all');
  const [toast, setToast] = useState('');

  const [likedIds, setLikedIds] = useLocalStorage<string[]>('liuguang:liked', []);
  const [favoriteIds, setFavoriteIds] = useLocalStorage<string[]>('liuguang:favorites', []);
  const [followingNames, setFollowingNames] = useLocalStorage<string[]>('liuguang:following', ['山野来信', '一口日常']);
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>('liuguang:history', []);
  const [comments, setComments] = useLocalStorage<Record<string, Comment[]>>('liuguang:comments', initialComments);
  const [readNotificationIds, setReadNotificationIds] = useLocalStorage<string[]>('liuguang:notices-read', []);
  const [profile, setProfile] = useLocalStorage<UserProfile>('liuguang:profile', initialProfile);
  useCloudProfile(user, !initializing, setProfile, initialProfile, updateUser);
  const { status: syncStatus, ready: libraryReady, retry: retrySync } = useCloudLibrary({
    user,
    ready: !initializing,
    likedIds,
    favoriteIds,
    followingNames,
    history,
    setLikedIds,
    setFavoriteIds,
    setFollowingNames,
    setHistory,
  });

  const selectedVideo = videos.find((video) => video.id === selectedVideoId) ?? null;
  const unreadCount = notifications.filter((item) => !readNotificationIds.includes(item.id)).length;

  const showToast = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    const onToast = (event: Event) => showToast((event as CustomEvent<string>).detail);
    window.addEventListener('liuguang:toast', onToast);
    return () => window.removeEventListener('liuguang:toast', onToast);
  }, [showToast]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const syncRoute = () => {
      setView(viewFromHash());
      setSelectedVideoId(videoFromUrl());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!selectedVideoId || !libraryReady) return;
    const watchedAt = Date.now();
    setHistory((previous) => [
      { videoId: selectedVideoId, watchedAt },
      ...previous.filter((entry) => entry.videoId !== selectedVideoId),
    ].slice(0, 100));
  }, [selectedVideoId, libraryReady, setHistory]);

  useEffect(() => {
    const titles: Record<View, string> = {
      home: '流光 · 看见美好生活',
      discover: query ? `搜索：${query} · 流光` : '发现 · 流光',
      following: '我的关注 · 流光',
      favorites: '我的收藏 · 流光',
      history: '观看历史 · 流光',
      notifications: '消息通知 · 流光',
      profile: `${profile.name}的主页 · 流光`,
    };
    document.title = titles[view];
  }, [view, query, profile.name]);

  const navigate = useCallback((target: View) => {
    setView(target);
    setSidebarOpen(false);
    if (viewFromHash() !== target) {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#/${target}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const search = useCallback((keyword: string) => {
    setQuery(keyword);
    navigate('discover');
  }, [navigate]);

  const toggleListItem = useCallback((setter: React.Dispatch<React.SetStateAction<string[]>>, id: string) => {
    setter((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  }, []);

  const toggleLike = useCallback((id: string) => {
    const wasLiked = likedIds.includes(id);
    toggleListItem(setLikedIds, id);
    showToast(wasLiked ? '已取消点赞' : '喜欢已记录');
  }, [likedIds, setLikedIds, showToast, toggleListItem]);

  const toggleFavorite = useCallback((id: string) => {
    const wasFavorited = favoriteIds.includes(id);
    toggleListItem(setFavoriteIds, id);
    showToast(wasFavorited ? '已取消收藏' : '已加入我的收藏');
  }, [favoriteIds, setFavoriteIds, showToast, toggleListItem]);

  const toggleFollow = useCallback((author: string) => {
    const wasFollowing = followingNames.includes(author);
    toggleListItem(setFollowingNames, author);
    showToast(wasFollowing ? `已取消关注 ${author}` : `已关注 ${author}`);
  }, [followingNames, setFollowingNames, showToast, toggleListItem]);

  const openVideo = useCallback((video: Video) => {
    const url = new URL(window.location.href);
    url.searchParams.set('v', video.id);
    window.history.pushState({ video: video.id }, '', url);
    setSelectedVideoId(video.id);
  }, []);

  const selectRecommendation = useCallback((video: Video) => {
    const url = new URL(window.location.href);
    url.searchParams.set('v', video.id);
    window.history.replaceState({ video: video.id }, '', url);
    setSelectedVideoId(video.id);
  }, []);

  const closeVideo = useCallback(() => {
    if (window.history.state?.video) {
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete('v');
      window.history.replaceState(null, '', url);
      setSelectedVideoId(null);
    }
  }, []);

  const reportProgress = useCallback((videoId: string, progress: number) => {
    setHistory((previous) => previous.map((entry) => (
      entry.videoId === videoId ? { ...entry, progress: Math.max(0, Math.round(progress)) } : entry
    )));
  }, [setHistory]);

  const updateProfile = useCallback(async (next: UserProfile) => {
    setProfile(next);
    if (!user) {
      showToast('个人资料已保存在当前浏览器');
      return;
    }
    try {
      const updated = await api.updateMe({ nickname: next.name, bio: next.bio });
      updateUser(updated);
      showToast('个人资料已同步到云端');
    } catch {
      showToast('资料已在本机更新，但云端同步失败，请稍后重试');
    }
  }, [user, setProfile, showToast, updateUser]);

  const addComment = useCallback((videoId: string, content: string) => {
    const comment: Comment = {
      id: `local-${Date.now()}`,
      author: profile.name,
      initial: profile.name.slice(0, 1),
      content,
      time: '刚刚',
      likes: 0,
    };
    setComments((previous) => ({
      ...previous,
      [videoId]: [comment, ...(previous[videoId] ?? [])],
    }));
    showToast('评论已发布');
  }, [profile.name, setComments, showToast]);

  const shareVideo = useCallback(async (video: Video) => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('v', video.id);
    const copied = await copyText(url.toString());
    showToast(copied ? '视频链接已复制，分享给朋友吧' : '暂时无法复制，请从浏览器地址栏复制链接');
  }, [showToast]);

  const readNotification = useCallback((id: string) => {
    setReadNotificationIds((previous) => previous.includes(id) ? previous : [...previous, id]);
  }, [setReadNotificationIds]);

  const recommendations = useMemo(() => {
    if (!selectedVideo) return [];
    return videos
      .filter((video) => video.id !== selectedVideo.id)
      .sort((a, b) => Number(b.category === selectedVideo.category) - Number(a.category === selectedVideo.category) || b.views - a.views);
  }, [selectedVideo]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <Sidebar
        view={view}
        open={sidebarOpen}
        unreadCount={unreadCount}
        userName={profile.name}
        onNavigate={navigate}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="app-workspace">
        <Header
          query={query}
          unreadCount={unreadCount}
          userName={profile.name}
          onSearch={search}
          onOpenVideo={openVideo}
          onNavigate={navigate}
          onOpenMenu={() => setSidebarOpen(true)}
        />
        <main id="main-content" className="main-content" tabIndex={-1}>
          {view === 'home' && (
            <HomePage
              likedIds={likedIds}
              favoriteIds={favoriteIds}
              followingNames={followingNames}
              onOpenVideo={openVideo}
              onLike={toggleLike}
              onFavorite={toggleFavorite}
              onFollow={toggleFollow}
            />
          )}
          {view === 'discover' && (
            <DiscoverPage query={query} likedIds={likedIds} onOpenVideo={openVideo} onLike={toggleLike} onSearch={search} />
          )}
          {view === 'following' && (
            <FollowingPage
              followingNames={followingNames}
              likedIds={likedIds}
              onFollow={toggleFollow}
              onOpenVideo={openVideo}
              onLike={toggleLike}
              onDiscover={() => navigate('discover')}
            />
          )}
          {view === 'favorites' && (
            <FavoritesPage
              favoriteIds={favoriteIds}
              likedIds={likedIds}
              onOpenVideo={openVideo}
              onLike={toggleLike}
              onDiscover={() => navigate('discover')}
              onClear={() => { setFavoriteIds([]); showToast('收藏已清空'); }}
            />
          )}
          {view === 'history' && (
            <HistoryPage
              history={history}
              onOpenVideo={openVideo}
              onRemove={(id) => setHistory((previous) => previous.filter((entry) => entry.videoId !== id))}
              onClear={() => {
                if (window.confirm('确定清空全部观看历史吗？')) {
                  setHistory([]);
                  showToast('观看历史已清空');
                }
              }}
              onDiscover={() => navigate('discover')}
            />
          )}
          {view === 'notifications' && (
            <NotificationsPage
              notifications={notifications}
              readIds={readNotificationIds}
              filter={notificationFilter}
              onFilterChange={setNotificationFilter}
              onRead={readNotification}
              onReadAll={() => { setReadNotificationIds(notifications.map((item) => item.id)); showToast('全部消息已标为已读'); }}
              onOpenVideo={openVideo}
            />
          )}
          {view === 'profile' && (
            <ProfilePage
              profile={profile}
              likedIds={likedIds}
              favoriteIds={favoriteIds}
              followingNames={followingNames}
              historyCount={history.length}
              onUpdateProfile={updateProfile}
              syncStatus={syncStatus}
              onRetrySync={retrySync}
              onOpenVideo={openVideo}
              onLike={toggleLike}
              onNavigateFavorites={() => navigate('favorites')}
              onNavigateHistory={() => navigate('history')}
              onDiscover={() => navigate('discover')}
            />
          )}

          <footer className="app-footer">
            <div className="footer-brand"><img src="/media/logo.png" alt="" /><strong>流光</strong><span>看见美好生活</span></div>
            <p>用短视频收藏日常里的光。演示视频来自 Mixkit 免费素材；游客数据保存在本机，登录后可同步到云端。</p>
            <div className="footer-links">
              <button onClick={() => navigate('discover')}>发现内容</button>
              <button onClick={() => navigate('notifications')}>消息中心</button>
              <a href="https://mixkit.co/free-stock-video/" target="_blank" rel="noreferrer">素材来源 ↗</a>
            </div>
          </footer>
        </main>
      </div>
      <MobileNav view={view} onNavigate={navigate} />

      {selectedVideo && (
        <WatchModal
          video={selectedVideo}
          comments={comments[selectedVideo.id] ?? []}
          liked={likedIds.includes(selectedVideo.id)}
          favorited={favoriteIds.includes(selectedVideo.id)}
          following={followingNames.includes(selectedVideo.author.name)}
          onClose={closeVideo}
          onLike={toggleLike}
          onFavorite={toggleFavorite}
          onFollow={toggleFollow}
          onAddComment={addComment}
          onShare={shareVideo}
          onProgress={reportProgress}
          startProgress={history.find((entry) => entry.videoId === selectedVideo.id)?.progress || 0}
          onSelectVideo={selectRecommendation}
          recommendations={recommendations}
        />
      )}

      <AuthModal />
      <MembershipModal />

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {toast && (toast.includes('无法') ? <Info size={18} /> : <CheckCircle2 size={18} />)}
        <span>{toast}</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
