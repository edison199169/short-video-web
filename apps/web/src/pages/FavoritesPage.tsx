import { useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { VideoGrid } from '../components/VideoGrid';
import { videos, type Video } from '../data/videos';

interface FavoritesPageProps {
  favoriteIds: string[];
  likedIds: string[];
  onOpenVideo: (video: Video) => void;
  onLike: (id: string) => void;
  onDiscover: () => void;
  onClear: () => void;
}

export function FavoritesPage({ favoriteIds, likedIds, onOpenVideo, onLike, onDiscover, onClear }: FavoritesPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const favorites = favoriteIds
    .map((id) => videos.find((video) => video.id === id))
    .filter((video): video is Video => Boolean(video));

  return (
    <div className="page library-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">SAVED FOR LATER</p>
          <h1>我的收藏</h1>
          <p>把喜欢的片段留在这里，有空时再看一遍。</p>
        </div>
        {favorites.length > 0 && (
          confirmClear ? (
            <div className="clear-confirm">
              <span>确定清空？</span>
              <button className="text-button danger" onClick={() => { onClear(); setConfirmClear(false); }}>确定</button>
              <button className="text-button" onClick={() => setConfirmClear(false)}>取消</button>
            </div>
          ) : (
            <button className="button button-quiet" onClick={() => setConfirmClear(true)}><Trash2 size={16} /> 清空收藏</button>
          )
        )}
      </div>
      {favorites.length > 0 && <div className="library-summary"><Bookmark size={16} /> 已收藏 {favorites.length} 个视频</div>}
      <VideoGrid
        videos={favorites}
        likedIds={likedIds}
        onOpen={onOpenVideo}
        onLike={onLike}
        emptyTitle="还没有收藏视频"
        emptyDescription="点击视频下方的收藏按钮，把心动的内容存起来。"
        emptyAction={<button className="button button-primary" onClick={onDiscover}>发现好视频</button>}
      />
    </div>
  );
}
