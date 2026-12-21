import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { formatDuration, type Video } from '../data/videos';

interface VideoPlayerProps {
  video: Video;
  autoPlay?: boolean;
  defaultMuted?: boolean;
  variant?: 'hero' | 'modal';
  onPlay?: () => void;
  onProgress?: (videoId: string, seconds: number) => void;
  startProgress?: number;
}

export function VideoPlayer({ video, autoPlay = false, defaultMuted = true, variant = 'hero', onPlay, onProgress, startProgress = 0 }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(defaultMuted);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.duration);
  const [fullscreen, setFullscreen] = useState(false);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);
  const lastProgressReport = useRef(0);
  const resumePending = useRef(true);
  const progressCallback = useRef(onProgress);
  progressCallback.current = onProgress;

  const reportProgress = (seconds: number) => {
    if (seconds > 1) progressCallback.current?.(video.id, seconds);
  };

  useEffect(() => {
    const element = videoRef.current;
    return () => {
      if (element && element.currentTime > 1) progressCallback.current?.(video.id, element.currentTime);
    };
  }, [video.id]);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    setCurrentTime(0);
    setDuration(video.duration);
    setFailed(false);
    setRate(1);
    resumePending.current = true;
    lastProgressReport.current = 0;
    element.playbackRate = 1;
    element.muted = defaultMuted;
    setMuted(defaultMuted);
    if (autoPlay) {
      element.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }, [video.id, autoPlay, defaultMuted]);

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  const togglePlay = () => {
    const element = videoRef.current;
    if (!element || failed) return;
    if (element.paused) {
      if (element.ended) element.currentTime = 0;
      element.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      element.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const element = videoRef.current;
    if (!element) return;
    const next = !muted;
    element.muted = next;
    if (!next && element.volume === 0) {
      element.volume = 0.65;
    }
    setMuted(next);
  };

  const seek = (value: number) => {
    const element = videoRef.current;
    if (!element) return;
    element.currentTime = value;
    setCurrentTime(value);
  };

  const changeVolume = (value: number) => {
    const element = videoRef.current;
    if (!element) return;
    element.volume = value;
    element.muted = value === 0;
    setMuted(value === 0);
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shellRef.current?.requestFullscreen();
    } catch {
      // Fullscreen can be blocked by an embedding browser.
    }
  };

  const cycleRate = () => {
    const rates = [1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    setRate(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      togglePlay();
    } else if (event.key.toLowerCase() === 'm') {
      toggleMute();
    }
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={shellRef}
      className={`video-player video-player-${variant} ${playing ? 'is-playing' : 'is-paused'}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={`${video.title} 播放器`}
    >
      <video
        ref={videoRef}
        src={video.src}
        poster={video.poster}
        preload={variant === 'hero' ? 'metadata' : 'auto'}
        playsInline
        muted={muted}
        onClick={togglePlay}
        onPlay={() => {
          setPlaying(true);
          onPlay?.();
        }}
        onPause={(event) => {
          setPlaying(false);
          reportProgress(event.currentTarget.currentTime);
        }}
        onEnded={(event) => {
          setPlaying(false);
          reportProgress(event.currentTarget.duration || 0);
        }}
        onTimeUpdate={(event) => {
          const time = event.currentTarget.currentTime;
          setCurrentTime(time);
          const now = Date.now();
          if (now - lastProgressReport.current > 10_000) {
            lastProgressReport.current = now;
            reportProgress(time);
          }
        }}
        onLoadedMetadata={(event) => {
          const actual = event.currentTarget.duration;
          if (Number.isFinite(actual)) setDuration(actual);
          if (resumePending.current) {
            resumePending.current = false;
            const target = Number.isFinite(actual) ? actual : video.duration;
            if (startProgress > 5 && startProgress < target - 10) {
              event.currentTarget.currentTime = startProgress;
              setCurrentTime(startProgress);
            }
          }
        }}
        onError={() => setFailed(true)}
      />
      <div className="player-top-gradient" />
      {!playing && !failed && (
        <button className="player-big-play" onClick={togglePlay} aria-label="播放视频">
          <Play size={30} fill="currentColor" />
        </button>
      )}
      {failed && <div className="player-error">视频暂时无法加载，请稍后重试。</div>}
      <div className="player-controls">
        <input
          className="player-progress"
          type="range"
          min={0}
          max={duration || video.duration}
          step={0.1}
          value={Math.min(currentTime, duration || video.duration)}
          onChange={(event) => seek(Number(event.target.value))}
          style={{ '--progress': `${progress}%` } as CSSProperties}
          aria-label="播放进度"
        />
        <div className="player-control-row">
          <button className="player-control" onClick={togglePlay} aria-label={playing ? '暂停' : '播放'}>
            {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
          </button>
          <div className="volume-control">
            <button className="player-control" onClick={toggleMute} aria-label={muted ? '取消静音' : '静音'}>
              {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              defaultValue={1}
              onChange={(event) => changeVolume(Number(event.target.value))}
              aria-label="音量"
            />
          </div>
          <span className="player-time">{formatDuration(currentTime)} / {formatDuration(duration)}</span>
          <span className="player-spacer" />
          <button className="player-rate" onClick={cycleRate} aria-label="切换播放速度">{rate}x</button>
          <button className="player-control" onClick={toggleFullscreen} aria-label={fullscreen ? '退出全屏' : '全屏'}>
            {fullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
