import { useMemo, useState } from 'react';
import { Check, Plus, Radio, UsersRound } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { EmptyState } from '../components/EmptyState';
import { VideoGrid } from '../components/VideoGrid';
import { formatCount, videos, type Author, type Video } from '../data/videos';

interface FollowingPageProps {
  followingNames: string[];
  likedIds: string[];
  onFollow: (name: string) => void;
  onOpenVideo: (video: Video) => void;
  onLike: (id: string) => void;
  onDiscover: () => void;
}

export function FollowingPage({ followingNames, likedIds, onFollow, onOpenVideo, onLike, onDiscover }: FollowingPageProps) {
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);
  const authors = useMemo(() => {
    const map = new Map<string, Author>();
    videos.forEach((video) => {
      if (!map.has(video.author.name)) map.set(video.author.name, video.author);
    });
    return [...map.values()];
  }, []);

  const followedVideos = videos.filter((video) => followingNames.includes(video.author.name));
  const visibleVideos = selectedAuthor && followingNames.includes(selectedAuthor)
    ? followedVideos.filter((video) => video.author.name === selectedAuthor)
    : followedVideos;
  const suggestions = authors.filter((author) => !followingNames.includes(author.name));

  return (
    <div className="page following-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">STAY CLOSE TO WHAT YOU LOVE</p>
          <h1>我的关注</h1>
          <p>你关注的创作者更新，都会出现在这里。</p>
        </div>
        <span className="following-count"><Radio size={17} /> {followingNames.length} 位创作者</span>
      </div>

      {followingNames.length > 0 && (
        <section className="following-strip" aria-label="已关注创作者">
          <button className={`following-person all ${selectedAuthor === null ? 'active' : ''}`} onClick={() => setSelectedAuthor(null)}>
            <span className="all-following-avatar"><UsersRound size={22} /></span>
            <strong>全部更新</strong>
            <small>{followedVideos.length} 个视频</small>
          </button>
          {authors.filter((author) => followingNames.includes(author.name)).map((author) => {
            const video = videos.find((item) => item.author.name === author.name)!;
            return (
              <button
                key={author.name}
                className={`following-person ${selectedAuthor === author.name ? 'active' : ''}`}
                onClick={() => setSelectedAuthor(selectedAuthor === author.name ? null : author.name)}
              >
                <Avatar author={author} size="lg" />
                <strong>{author.name}</strong>
                <small>{formatCount(video.likes * 18)} 粉丝</small>
              </button>
            );
          })}
        </section>
      )}

      {followingNames.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="还没有关注的创作者"
          description="关注感兴趣的人，不错过他们的每一次更新。"
          action={<button className="button button-primary" onClick={onDiscover}>去发现创作者</button>}
        />
      ) : (
        <section className="content-section">
          <div className="section-heading">
            <div><h2>{selectedAuthor ? `${selectedAuthor}的作品` : '最新关注动态'}</h2><span>按发布时间为你整理</span></div>
            {selectedAuthor && <button className="text-button" onClick={() => setSelectedAuthor(null)}>查看全部</button>}
          </div>
          <VideoGrid
            videos={visibleVideos}
            likedIds={likedIds}
            onOpen={onOpenVideo}
            onLike={onLike}
            emptyTitle="暂时没有更新"
            emptyDescription="去看看其他创作者的精彩作品吧。"
          />
        </section>
      )}

      {suggestions.length > 0 && (
        <section className="suggested-creators content-section">
          <div className="section-heading"><div><h2>你可能感兴趣的创作者</h2><span>发现更多同好</span></div></div>
          <div className="creator-grid">
            {suggestions.slice(0, 4).map((author) => {
              const video = videos.find((item) => item.author.name === author.name)!;
              return (
                <article className="creator-card" key={author.name}>
                  <div className="creator-card-bg" style={{ background: author.gradient }} />
                  <Avatar author={author} size="lg" />
                  <h3>{author.name}</h3>
                  <p>{video.tags.slice(0, 2).join(' · ')}</p>
                  <span>{formatCount(video.likes * 18)} 粉丝 · {videos.filter((item) => item.author.name === author.name).length} 个作品</span>
                  <button className="button button-secondary" onClick={() => onFollow(author.name)}>
                    <Plus size={15} /> 关注
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {followingNames.length > 0 && suggestions.length === 0 && (
        <div className="all-followed-note"><Check size={17} /> 你已经关注了全部创作者，去发现更多新内容吧。</div>
      )}
    </div>
  );
}
