import { Bell, CheckCheck, Heart, Settings2, Sparkles, Video as VideoIcon } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { videos, type Video } from '../data/videos';
import type { AppNotification } from '../types';

interface NotificationsPageProps {
  notifications: AppNotification[];
  readIds: string[];
  filter: 'all' | 'unread';
  onFilterChange: (filter: 'all' | 'unread') => void;
  onRead: (id: string) => void;
  onReadAll: () => void;
  onOpenVideo: (video: Video) => void;
}

const icons = {
  update: VideoIcon,
  like: Heart,
  system: Sparkles,
};

export function NotificationsPage({
  notifications,
  readIds,
  filter,
  onFilterChange,
  onRead,
  onReadAll,
  onOpenVideo,
}: NotificationsPageProps) {
  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length;
  const visible = filter === 'unread' ? notifications.filter((item) => !readIds.includes(item.id)) : notifications;

  return (
    <div className="page notifications-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">STAY IN THE LOOP</p>
          <h1>消息通知</h1>
          <p>{unreadCount > 0 ? `你有 ${unreadCount} 条未读消息。` : '所有消息都已读完，享受此刻的安静。'}</p>
        </div>
        {unreadCount > 0 && <button className="button button-quiet" onClick={onReadAll}><CheckCheck size={16} /> 全部已读</button>}
      </div>

      <div className="notification-tabs" role="tablist" aria-label="通知筛选">
        <button role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'active' : ''} onClick={() => onFilterChange('all')}>全部消息</button>
        <button role="tab" aria-selected={filter === 'unread'} className={filter === 'unread' ? 'active' : ''} onClick={() => onFilterChange('unread')}>未读 <span>{unreadCount}</span></button>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={Bell} title="没有未读消息" description="新的动态和互动消息会出现在这里。" action={<button className="button button-secondary" onClick={() => onFilterChange('all')}>查看全部消息</button>} />
      ) : (
        <div className="notification-list">
          {visible.map((item) => {
            const Icon = icons[item.type];
            const unread = !readIds.includes(item.id);
            const video = item.videoId ? videos.find((entry) => entry.id === item.videoId) : undefined;
            const content = (
              <>
                <span className={`notification-type-icon type-${item.type}`}><Icon size={20} /></span>
                <span className="notification-copy">
                  <span className="notification-title"><strong>{item.title}</strong>{unread && <i />}</span>
                  <span className="notification-content">{item.content}</span>
                  <time>{item.time}</time>
                </span>
                {video && <img className="notification-thumb" src={video.poster} alt="" />}
              </>
            );
            return (
              <button
                key={item.id}
                className={`notification-item ${unread ? 'unread' : ''}`}
                onClick={() => {
                  onRead(item.id);
                  if (video) onOpenVideo(video);
                }}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
      <p className="notification-footnote"><Settings2 size={14} /> 通知状态仅保存在当前浏览器，点击消息可标记为已读。</p>
    </div>
  );
}
