import { useMemo, useState } from 'react';
import { Compass, RotateCcw, Search, TrendingUp } from 'lucide-react';
import { CategoryTabs } from '../components/CategoryTabs';
import { VideoGrid } from '../components/VideoGrid';
import { formatCount, videos, type Video } from '../data/videos';

interface DiscoverPageProps {
  query: string;
  likedIds: string[];
  onOpenVideo: (video: Video) => void;
  onLike: (id: string) => void;
  onSearch: (query: string) => void;
}

const hotKeywords = ['治愈系', '早餐灵感', '城市夜景', '猫咪', '旅行', '美妆护肤'];

export function DiscoverPage({ query, likedIds, onOpenVideo, onLike, onSearch }: DiscoverPageProps) {
  const [category, setCategory] = useState('推荐');
  const [sort, setSort] = useState('recommended');

  const results = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const filtered = videos.filter((video) => {
      const inCategory = category === '推荐' || video.category === category;
      const searchable = `${video.title} ${video.description} ${video.author.name} ${video.category} ${video.tags.join(' ')}`.toLowerCase();
      return inCategory && (!keyword || searchable.includes(keyword));
    });
    if (sort === 'views') return [...filtered].sort((a, b) => b.views - a.views);
    if (sort === 'likes') return [...filtered].sort((a, b) => b.likes - a.likes);
    return filtered;
  }, [query, category, sort]);

  const reset = () => {
    setCategory('推荐');
    setSort('recommended');
    onSearch('');
  };

  return (
    <div className="page discover-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">EXPLORE SOMETHING NEW</p>
          <h1>{query ? `“${query}”的搜索结果` : '发现更大的世界'}</h1>
          <p>{query ? `找到 ${results.length} 个相关视频，换个关键词也许会有新惊喜。` : '从热门话题到兴趣分类，下一段喜欢就在这里。'}</p>
        </div>
        <span className="page-title-icon"><Compass size={28} /></span>
      </div>

      {!query && (
        <section className="topic-strip" aria-label="热门搜索">
          <span><TrendingUp size={17} /> 大家都在搜</span>
          {hotKeywords.map((keyword) => (
            <button key={keyword} onClick={() => onSearch(keyword)}>#{keyword}</button>
          ))}
        </section>
      )}

      <div className="filter-bar">
        <CategoryTabs active={category} onChange={setCategory} />
        <label className="sort-select">
          <span className="sr-only">排序方式</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="recommended">综合推荐</option>
            <option value="views">最多观看</option>
            <option value="likes">最多点赞</option>
          </select>
        </label>
      </div>

      {query && (
        <div className="results-summary">
          <span>共 <strong>{results.length}</strong> 个结果</span>
          <button onClick={reset}><RotateCcw size={14} /> 清除筛选</button>
        </div>
      )}

      <VideoGrid
        videos={results}
        likedIds={likedIds}
        onOpen={onOpenVideo}
        onLike={onLike}
        searchEmpty={Boolean(query)}
        emptyTitle={query ? '没有找到相关内容' : '这个分类还没有视频'}
        emptyDescription={query ? '试试更短的关键词，或切换到其他分类。' : '看看其他分类，发现更多精彩内容。'}
        emptyAction={<button className="button button-secondary" onClick={reset}><Search size={16} /> 浏览全部视频</button>}
      />

      {!query && category === '推荐' && (
        <section className="creator-callout">
          <div><span className="callout-kicker">本周创作者</span><h2>认真生活的人，都值得被看见</h2><p>关注喜欢的创作者，让每一次更新都不错过。</p></div>
          <div className="creator-avatars">
            {videos.slice(0, 5).map((video) => <span key={video.id} style={{ background: video.author.gradient }}>{video.author.initial}</span>)}
          </div>
          <button className="button button-primary" onClick={() => onOpenVideo([...videos].sort((a, b) => b.favorites - a.favorites)[0])}>看看本周精选</button>
          <span className="callout-decoration">✦</span>
        </section>
      )}

      {!query && category === '推荐' && (
        <section className="content-section trending-topics">
          <div className="section-heading"><div><h2>热门话题</h2><span>跟着话题，发现同好</span></div></div>
          <div className="topic-grid">
            {[
              { tag: '治愈系风景', count: 1286, video: videos[0], color: 'green' },
              { tag: '今天吃什么', count: 968, video: videos[1], color: 'orange' },
              { tag: '城市漫游计划', count: 436, video: videos[3], color: 'blue' },
              { tag: '萌宠治愈日常', count: 2460, video: videos[5], color: 'pink' },
            ].map((topic, index) => (
              <button key={topic.tag} className={`topic-card topic-${topic.color}`} onClick={() => onOpenVideo(topic.video)}>
                <span className="topic-rank">0{index + 1}</span>
                <div><strong>#{topic.tag}</strong><small>{formatCount(topic.count * 10000)} 次播放</small></div>
                <span className="topic-arrow">↗</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
