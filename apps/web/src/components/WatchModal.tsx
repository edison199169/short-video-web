import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Heart,
  Link2,
  MessageCircle,
  Plus,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { VideoPlayer } from './VideoPlayer';
import { formatCount, type Comment, type Video } from '../data/videos';

interface WatchModalProps {
  video: Video;
  comments: Comment[];
  liked: boolean;
  favorited: boolean;
  following: boolean;
  onClose: () => void;
  onLike: (id: string) => void;
  onFavorite: (id: string) => void;
  onFollow: (author: string) => void;
  onAddComment: (videoId: string, content: string) => void;
  onShare: (video: Video) => void;
  onProgress: (videoId: string, seconds: number) => void;
  startProgress: number;
  onSelectVideo: (video: Video) => void;
  recommendations: Video[];
}

export function WatchModal({
  video,
  comments,
  liked,
  favorited,
  following,
  onClose,
  onLike,
  onFavorite,
  onFollow,
  onAddComment,
  onShare,
  onProgress,
  startProgress,
  onSelectVideo,
  recommendations,
}: WatchModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]',
      )).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const submitComment = (event: FormEvent) => {
    event.preventDefault();
    const content = comment.trim();
    if (!content) return;
    onAddComment(video.id, content);
    setComment('');
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className="watch-modal" role="dialog" aria-modal="true" aria-labelledby="watch-title" ref={dialogRef}>
        <button ref={closeRef} className="modal-close icon-button" onClick={onClose} aria-label="关闭视频详情">
          <X size={22} />
        </button>
        <div className="watch-player-column">
          <VideoPlayer video={video} autoPlay variant="modal" onProgress={onProgress} startProgress={startProgress} />
        </div>
        <aside className="watch-details">
          <div className="watch-author">
            <Avatar author={video.author} size="lg" />
            <div>
              <h3>{video.author.name} {video.author.verified && <BadgeCheck size={15} className="verified-icon" />}</h3>
              <p>{formatCount(video.likes * 18)} 粉丝</p>
            </div>
            <button
              className={`follow-button ${following ? 'is-following' : ''}`}
              onClick={() => onFollow(video.author.name)}
              aria-pressed={following}
            >
              {following ? '已关注' : <><Plus size={15} /> 关注</>}
            </button>
          </div>

          <div className="watch-title-block">
            <h2 id="watch-title">{video.title}</h2>
            <p>{video.description}</p>
            <div className="tag-list">
              {video.tags.map((tag) => <span key={tag}>#{tag}</span>)}
            </div>
            <p className="watch-meta">{formatCount(video.views)} 次观看 · {video.publishedAt}</p>
          </div>

          <div className="watch-actions">
            <button className={liked ? 'active' : ''} onClick={() => onLike(video.id)} aria-pressed={liked}>
              <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
              <span>{formatCount(video.likes + (liked ? 1 : 0))}</span>
            </button>
            <button className={favorited ? 'active' : ''} onClick={() => onFavorite(video.id)} aria-pressed={favorited}>
              <Bookmark size={20} fill={favorited ? 'currentColor' : 'none'} />
              <span>{formatCount(video.favorites + (favorited ? 1 : 0))}</span>
            </button>
            <button onClick={() => onShare(video)}>
              <Share2 size={20} /><span>{formatCount(video.shares)}</span>
            </button>
            <a href={video.sourcePage} target="_blank" rel="noreferrer" title="查看 Mixkit 原始素材页面">
              <Link2 size={20} /><span>素材来源</span>
            </a>
          </div>

          <section className="comments-section">
            <h4><MessageCircle size={18} /> 评论 <span>{comments.length}</span></h4>
            <form className="comment-form" onSubmit={submitComment}>
              <span className="current-user-avatar">我</span>
              <input
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={300}
                placeholder="说点什么，和大家一起交流…"
                aria-label="发表评论"
              />
              <button type="submit" disabled={!comment.trim()} aria-label="发送评论"><Send size={17} /></button>
            </form>
            <div className="comment-list">
              {comments.length === 0 && <p className="comment-empty">还没有评论，来说点什么吧。</p>}
              {comments.map((item) => (
                <div className="comment" key={item.id}>
                  <span className="comment-avatar">{item.initial}</span>
                  <div>
                    <p className="comment-author">{item.author}</p>
                    <p className="comment-content">{item.content}</p>
                    <p className="comment-time">{item.time}</p>
                  </div>
                  <span className="comment-likes"><Heart size={13} /> {item.likes}</span>
                </div>
              ))}
            </div>
          </section>

          {recommendations.length > 0 && (
            <section className="modal-recommendations">
              <h4>接下来看</h4>
              {recommendations.slice(0, 3).map((item) => (
                <button key={item.id} onClick={() => onSelectVideo(item)} className="modal-recommendation">
                  <img src={item.poster} alt="" />
                  <span><strong>{item.title}</strong><small>{item.author.name} · {formatCount(item.views)} 观看</small></span>
                </button>
              ))}
            </section>
          )}
          <p className="stock-disclaimer">本视频为 Mixkit 免费授权演示素材，非 Seedance 生成。</p>
        </aside>
      </div>
    </div>
  );
}
