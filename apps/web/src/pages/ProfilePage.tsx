import { useState, type FormEvent } from 'react';
import {
  Bookmark,
  Check,
  Clock3,
  Heart,
  Pencil,
  Settings2,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { VideoGrid } from '../components/VideoGrid';
import { videos, type Video } from '../data/videos';
import type { UserProfile } from '../types';

interface ProfilePageProps {
  profile: UserProfile;
  likedIds: string[];
  favoriteIds: string[];
  followingNames: string[];
  historyCount: number;
  onUpdateProfile: (profile: UserProfile) => void;
  onOpenVideo: (video: Video) => void;
  onLike: (id: string) => void;
  onNavigateFavorites: () => void;
  onNavigateHistory: () => void;
  onDiscover: () => void;
}

type Tab = 'likes' | 'favorites' | 'about';

export function ProfilePage({
  profile,
  likedIds,
  favoriteIds,
  followingNames,
  historyCount,
  onUpdateProfile,
  onOpenVideo,
  onLike,
  onNavigateFavorites,
  onNavigateHistory,
  onDiscover,
}: ProfilePageProps) {
  const [tab, setTab] = useState<Tab>('likes');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);

  const likedVideos = likedIds.map((id) => videos.find((video) => video.id === id)).filter((video): video is Video => Boolean(video));
  const favoriteVideos = favoriteIds.map((id) => videos.find((video) => video.id === id)).filter((video): video is Video => Boolean(video));

  const startEdit = () => {
    setName(profile.name);
    setBio(profile.bio);
    setEditing(true);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onUpdateProfile({ name: trimmedName, bio: bio.trim() });
    setEditing(false);
  };

  return (
    <div className="page profile-page">
      <section className="profile-hero">
        <div className="profile-cover">
          <span className="profile-orb orb-one" />
          <span className="profile-orb orb-two" />
          <span className="profile-cover-word">LIUGUANG</span>
        </div>
        <div className="profile-main">
          <span className="profile-avatar">{profile.name.slice(0, 1)}</span>
          <div className="profile-identity">
            <h1>{profile.name}</h1>
            <p>{profile.bio || '记录每一种热爱，收藏每一次心动。'}</p>
            <span className="profile-id">流光号：LG_20251221</span>
          </div>
          <button className="button button-secondary edit-profile-button" onClick={startEdit}><Pencil size={15} /> 编辑资料</button>
        </div>
        <div className="profile-stats">
          <button onClick={() => setTab('likes')}><strong>{likedIds.length}</strong><span>喜欢</span></button>
          <button onClick={onNavigateFavorites}><strong>{favoriteIds.length}</strong><span>收藏</span></button>
          <div><strong>{followingNames.length}</strong><span>关注</span></div>
          <button onClick={onNavigateHistory}><strong>{historyCount}</strong><span>看过</span></button>
        </div>
      </section>

      {editing && (
        <section className="profile-edit-panel">
          <div className="profile-edit-heading"><Settings2 size={18} /><h2>编辑个人资料</h2></div>
          <form onSubmit={save}>
            <label>
              <span>昵称</span>
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={16} required placeholder="输入你的昵称" />
              <small>{name.length}/16</small>
            </label>
            <label>
              <span>个性签名</span>
              <input value={bio} onChange={(event) => setBio(event.target.value)} maxLength={60} placeholder="介绍一下自己吧" />
              <small>{bio.length}/60</small>
            </label>
            <div className="profile-edit-actions">
              <button type="button" className="button button-quiet" onClick={() => setEditing(false)}>取消</button>
              <button type="submit" className="button button-primary" disabled={!name.trim()}><Check size={16} /> 保存</button>
            </div>
          </form>
        </section>
      )}

      <div className="profile-tabs" role="tablist" aria-label="个人内容">
        <button role="tab" aria-selected={tab === 'likes'} className={tab === 'likes' ? 'active' : ''} onClick={() => setTab('likes')}><Heart size={17} /> 喜欢 <span>{likedVideos.length}</span></button>
        <button role="tab" aria-selected={tab === 'favorites'} className={tab === 'favorites' ? 'active' : ''} onClick={() => setTab('favorites')}><Bookmark size={17} /> 收藏 <span>{favoriteVideos.length}</span></button>
        <button role="tab" aria-selected={tab === 'about'} className={tab === 'about' ? 'active' : ''} onClick={() => setTab('about')}><UserRound size={17} /> 关于我</button>
      </div>

      {tab === 'likes' && (
        <VideoGrid
          videos={likedVideos}
          likedIds={likedIds}
          onOpen={onOpenVideo}
          onLike={onLike}
          emptyTitle="还没有喜欢的视频"
          emptyDescription="遇到心动的内容，点一下爱心就会出现在这里。"
          emptyAction={<button className="button button-primary" onClick={onDiscover}>去发现视频</button>}
        />
      )}
      {tab === 'favorites' && (
        <VideoGrid
          videos={favoriteVideos}
          likedIds={likedIds}
          onOpen={onOpenVideo}
          onLike={onLike}
          emptyTitle="收藏夹还是空的"
          emptyDescription="把想看的视频收藏起来，留给以后慢慢欣赏。"
          emptyAction={<button className="button button-primary" onClick={onNavigateFavorites}>管理我的收藏</button>}
        />
      )}
      {tab === 'about' && (
        <section className="about-panel">
          <span className="about-icon"><Sparkles size={25} /></span>
          <h2>{profile.name}的流光小世界</h2>
          <p>{profile.bio || '这里还没有填写个性签名。'}</p>
          <div className="about-details">
            <div><span>关注的创作者</span><strong>{followingNames.length} 位</strong></div>
            <div><span>收藏的好内容</span><strong>{favoriteIds.length} 个</strong></div>
            <div><span>留下的观看足迹</span><strong>{historyCount} 条</strong></div>
          </div>
          <button className="button button-secondary" onClick={onNavigateHistory}><Clock3 size={16} /> 查看观看历史</button>
          <small>个人资料与互动数据仅保存在当前浏览器。</small>
        </section>
      )}
    </div>
  );
}
