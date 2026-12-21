import type { AppNotification } from '../types';

export const notifications: AppNotification[] = [
  {
    id: 'notice-1',
    type: 'update',
    title: '你关注的山野来信更新了',
    content: '把周末交给山野与微风，一起去自然里深呼吸。',
    time: '2 小时前',
    videoId: 'nature',
  },
  {
    id: 'notice-2',
    type: 'like',
    title: '晚风赞了你的评论',
    content: '“看着这片绿色，心情一下子就安静下来了。”',
    time: '昨天 21:08',
    videoId: 'nature',
  },
  {
    id: 'notice-3',
    type: 'update',
    title: '一口日常发布了新作品',
    content: '一碗酸奶水果，接住清晨的温柔。',
    time: '5 小时前',
    videoId: 'food',
  },
  {
    id: 'notice-4',
    type: 'system',
    title: '欢迎来到流光',
    content: '这里收集自然、美食与生活的闪光片刻。喜欢的视频可以收藏，随时回来再看。',
    time: '3 天前',
  },
];
