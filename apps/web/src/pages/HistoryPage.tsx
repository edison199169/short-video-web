import { Clock3, Play, Trash2, X } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { formatCount, formatDuration, videos, type Video } from '../data/videos';
import type { HistoryEntry } from '../types';

interface HistoryPageProps {
  history: HistoryEntry[];
  onOpenVideo: (video: Video) => void;
  onRemove: (videoId: string) => void;
  onClear: () => void;
  onDiscover: () => void;
}

function dayLabel(timestamp: number) {
  const date = new Date(timestamp);
  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startToday - startDate) / 86400000);
  if (days === 0) return '今天';
  if (days === 1) return '昨天';
  if (days > 1 && days < 7) return `${days} 天前`;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function timeLabel(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function HistoryPage({ history, onOpenVideo, onRemove, onClear, onDiscover }: HistoryPageProps) {
  const items = history
    .map((entry) => ({ entry, video: videos.find((video) => video.id === entry.videoId) }))
    .filter((item): item is { entry: HistoryEntry; video: Video } => Boolean(item.video));

  const groups = items.reduce<{ label: string; items: typeof items }[]>((result, item) => {
    const label = dayLabel(item.entry.watchedAt);
    const existing = result.find((group) => group.label === label);
    if (existing) existing.items.push(item);
    else result.push({ label, items: [item] });
    return result;
  }, []);

  return (
    <div className="page history-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">YOUR WATCHING FOOTPRINTS</p>
          <h1>观看历史</h1>
          <p>最近看过的视频，都帮你记在这里。</p>
        </div>
        {items.length > 0 && <button className="button button-quiet" onClick={onClear}><Trash2 size={16} /> 清空历史</button>}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Clock3}
          title="还没有观看记录"
          description="打开一个视频，开始你的流光之旅吧。"
          action={<button className="button button-primary" onClick={onDiscover}>去看精选视频</button>}
        />
      ) : (
        <>
          <div className="history-toolbar">
            <span><Clock3 size={16} /> 共 {items.length} 条观看记录</span>
            <button onClick={() => onOpenVideo(items[0].video)}><Play size={15} fill="currentColor" /> 继续观看最近视频</button>
          </div>
          {groups.map((group) => (
            <section className="history-group" key={group.label}>
              <h2>{group.label}</h2>
              <div className="history-list">
                {group.items.map(({ entry, video }) => (
                  <article className="history-item" key={video.id}>
                    <button className="history-thumb" onClick={() => onOpenVideo(video)} aria-label={`继续观看：${video.title}`}>
                      <img src={video.poster} alt="" loading="lazy" />
                      <span className="history-play"><Play size={18} fill="currentColor" /></span>
                      <span>{formatDuration(video.duration)}</span>
                      {Boolean(entry.progress && entry.progress > 5) && (
                        <span className="history-progress" aria-label={`已观看 ${formatDuration(entry.progress || 0)}`}>
                          <i style={{ width: `${Math.min(100, ((entry.progress || 0) / video.duration) * 100)}%` }} />
                        </span>
                      )}
                    </button>
                    <div className="history-copy">
                      <button className="history-title" onClick={() => onOpenVideo(video)}>{video.title}</button>
                      <p>{video.author.name} · {video.category}</p>
                      <span>{formatCount(video.views)} 次观看{entry.progress ? ` · 看到 ${formatDuration(entry.progress)}` : ''}</span>
                    </div>
                    <div className="history-side">
                      <time>{timeLabel(entry.watchedAt)}</time>
                      <button className="icon-button" onClick={() => onRemove(video.id)} aria-label={`删除 ${video.title} 的观看记录`} title="删除记录"><X size={18} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
          <p className="history-note">登录后观看记录与播放进度可跨设备同步；删除单条记录会同步更新云端。</p>
        </>
      )}
    </div>
  );
}
