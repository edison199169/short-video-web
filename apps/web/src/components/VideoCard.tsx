import { Play, Heart } from 'lucide-react';
import { Avatar } from './Avatar';
import { formatCount, formatDuration, type Video } from '../data/videos';

interface VideoCardProps {
  video: Video;
  liked: boolean;
  onOpen: (video: Video) => void;
  onLike: (id: string) => void;
}

export function VideoCard({ video, liked, onOpen, onLike }: VideoCardProps) {
  return (
    <article className="video-card">
      <button className="video-thumb" onClick={() => onOpen(video)} aria-label={`播放：${video.title}`}>
        <img src={video.poster} alt={video.title} loading="lazy" />
        <span className="thumb-shade" />
        <span className="thumb-category">{video.category}</span>
        <span className="thumb-duration">{formatDuration(video.duration)}</span>
        <span className="thumb-play"><Play fill="currentColor" size={20} /></span>
      </button>
      <div className="video-card-body">
        <Avatar author={video.author} size="sm" />
        <div className="video-card-copy">
          <button className="video-card-title" onClick={() => onOpen(video)}>{video.title}</button>
          <p>{video.author.name}</p>
          <span>{formatCount(video.views)} 次观看 · {video.publishedAt}</span>
        </div>
        <button
          className={`icon-button card-like ${liked ? 'is-liked' : ''}`}
          onClick={() => onLike(video.id)}
          aria-label={liked ? '取消点赞' : '点赞'}
          aria-pressed={liked}
        >
          <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
        </button>
      </div>
    </article>
  );
}
