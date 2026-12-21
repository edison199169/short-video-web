import { HeartOff, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Video } from '../data/videos';
import { EmptyState } from './EmptyState';
import { VideoCard } from './VideoCard';

interface VideoGridProps {
  videos: Video[];
  likedIds: string[];
  onOpen: (video: Video) => void;
  onLike: (id: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  searchEmpty?: boolean;
}

export function VideoGrid({
  videos,
  likedIds,
  onOpen,
  onLike,
  emptyTitle = '这里还空空的',
  emptyDescription = '去发现一些喜欢的视频吧。',
  emptyAction,
  searchEmpty = false,
}: VideoGridProps) {
  if (videos.length === 0) {
    return (
      <EmptyState
        icon={searchEmpty ? SearchX : HeartOff}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="video-grid">
      {videos.map((video) => (
        <VideoCard
          key={video.id}
          video={video}
          liked={likedIds.includes(video.id)}
          onOpen={onOpen}
          onLike={onLike}
        />
      ))}
    </div>
  );
}
