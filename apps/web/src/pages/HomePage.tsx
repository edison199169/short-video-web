import { useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Flame,
  Heart,
  Play,
  Plus,
  Check,
  ChevronRight,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { CategoryTabs } from '../components/CategoryTabs';
import { VideoGrid } from '../components/VideoGrid';
import { VideoPlayer } from '../components/VideoPlayer';
import { formatCount, videos, type Video } from '../data/videos';

interface HomePageProps {
  likedIds: string[];
  favoriteIds: string[];
  followingNames: string[];
  onOpenVideo: (video: Video) => void;
  onLike: (id: string) => void;
  onFavorite: (id: string) => void;
  onFollow: (author: string) => void;
}

export function HomePage({
  likedIds,
  favoriteIds,
  followingNames,
  onOpenVideo,
  onLike,
  onFavorite,
  onFollow,
}: HomePageProps) {
  const [category, setCategory] = useState('推荐');
  const [selectedId, setSelectedId] = useState('nature');

  const filtered = category === '推荐' ? videos : videos.filter((video) => video.category === category);
  const hero = filtered.find((video) => video.id === selectedId) ?? filtered[0];
  const gridVideos = hero ? filtered.filter((video) => video.id !== hero.id) : [];
  const trending = [...videos].sort((a, b) => b.views - a.views).slice(0, 5);
  const liked = hero ? likedIds.includes(hero.id) : false;
  const favorited = hero ? favoriteIds.includes(hero.id) : false;
  const following = hero ? followingNames.includes(hero.author.name) : false;

  return (
    <div className="page home-page">
      <div className="home-heading">
        <div>
          <p className="eyebrow">GOOD MOMENTS, GOOD LIFE</p>
          <h1>发现生活的闪光片段</h1>
        </div>
        <span className="home-date">精选内容 · 每日更新</span>
      </div>
      <CategoryTabs active={category} onChange={setCategory} />

      {hero ? (
        <>
          <section className="featured-layout" aria-label="精选视频">
            <article className="featured-card">
              <div className="featured-player-wrap">
                <VideoPlayer key={hero.id} video={hero} variant="hero" />
                <span className="featured-badge"><Flame size={14} /> 编辑精选</span>
              </div>
              <div className="featured-info">
                <div className="featured-title-row">
                  <div>
                    <h2>{hero.title}</h2>
                    <p>{hero.description}</p>
                  </div>
                  <button className="button button-primary featured-watch" onClick={() => onOpenVideo(hero)}>
                    <Play size={16} fill="currentColor" /> 观看视频
                  </button>
                </div>
                <div className="featured-meta-row">
                  <div className="featured-author">
                    <Avatar author={hero.author} size="md" />
                    <div>
                      <strong>{hero.author.name} {hero.author.verified && <BadgeCheck size={14} className="verified-icon" />}</strong>
                      <span>{formatCount(hero.views)} 次观看 · {hero.publishedAt}</span>
                    </div>
                    <button
                      className={`follow-button ${following ? 'is-following' : ''}`}
                      onClick={() => onFollow(hero.author.name)}
                    >
                      {following ? <><Check size={14} /> 已关注</> : <><Plus size={14} /> 关注</>}
                    </button>
                  </div>
                  <div className="featured-actions">
                    <button className={liked ? 'active' : ''} onClick={() => onLike(hero.id)} aria-pressed={liked}>
                      <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
                      {formatCount(hero.likes + (liked ? 1 : 0))}
                    </button>
                    <button className={favorited ? 'active' : ''} onClick={() => onFavorite(hero.id)} aria-pressed={favorited}>
                      <Bookmark size={18} fill={favorited ? 'currentColor' : 'none'} />
                      {favorited ? '已收藏' : '收藏'}
                    </button>
                  </div>
                </div>
              </div>
            </article>

            <aside className="trending-card">
              <div className="trending-head">
                <div><Flame size={19} /><h2>热门榜单</h2></div>
                <span>实时热度</span>
              </div>
              <div className="trending-list">
                {trending.map((video, index) => (
                  <button
                    key={video.id}
                    className={`trending-item ${hero.id === video.id ? 'active' : ''}`}
                    onClick={() => { setCategory('推荐'); setSelectedId(video.id); }}
                  >
                    <span className={`rank-number rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
                    <img src={video.poster} alt="" loading="lazy" />
                    <span className="trending-copy">
                      <strong>{video.title}</strong>
                      <small>{video.author.name}</small>
                      <em>{formatCount(video.views)} 观看</em>
                    </span>
                  </button>
                ))}
              </div>
              <button className="trending-more" onClick={() => onOpenVideo(trending[0])}>
                打开本周热门 <ChevronRight size={16} />
              </button>
            </aside>
          </section>

          <section className="content-section">
            <div className="section-heading">
              <div><h2>{category === '推荐' ? '猜你喜欢' : `${category}精选`}</h2><span>为你挑选的优质短视频</span></div>
              <span className="section-count">{gridVideos.length} 个视频</span>
            </div>
            <VideoGrid videos={gridVideos} likedIds={likedIds} onOpen={onOpenVideo} onLike={onLike} />
          </section>
        </>
      ) : (
        <VideoGrid
          videos={[]}
          likedIds={likedIds}
          onOpen={onOpenVideo}
          onLike={onLike}
          emptyTitle={`暂时没有${category}内容`}
          emptyDescription="换个分类看看，更多精彩正在路上。"
        />
      )}
    </div>
  );
}
