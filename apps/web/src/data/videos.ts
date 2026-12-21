export interface Author {
  name: string;
  initial: string;
  gradient: string;
  verified?: boolean;
}

export interface Comment {
  id: string;
  author: string;
  initial: string;
  content: string;
  time: string;
  likes: number;
}

export interface Video {
  id: string;
  title: string;
  description: string;
  category: string;
  author: Author;
  src: string;
  poster: string;
  duration: number;
  views: number;
  likes: number;
  favorites: number;
  shares: number;
  publishedAt: string;
  tags: string[];
  sourcePage: string;
  sourceId: number;
  comments: Comment[];
}

const authors = {
  nature: { name: '山野来信', initial: '山', gradient: 'linear-gradient(135deg,#78c6a3,#287a68)', verified: true },
  food: { name: '一口日常', initial: '食', gradient: 'linear-gradient(135deg,#f2b36d,#c76845)', verified: true },
  beauty: { name: '桃桃美妆日记', initial: '桃', gradient: 'linear-gradient(135deg,#f49ab6,#a85c8f)', verified: true },
  city: { name: '城市漫游者', initial: '城', gradient: 'linear-gradient(135deg,#78a9ff,#5b54c8)' },
  travel: { name: '和风旅行簿', initial: '旅', gradient: 'linear-gradient(135deg,#73d2de,#377d9c)', verified: true },
  animals: { name: '毛茸茸星球', initial: '毛', gradient: 'linear-gradient(135deg,#e7c58f,#9a744d)' },
  tech: { name: '代码与诗意', initial: '码', gradient: 'linear-gradient(135deg,#7ee0c3,#397c83)' },
  coast: { name: '夏日海岸线', initial: '海', gradient: 'linear-gradient(135deg,#70c8ee,#3867c7)' },
} satisfies Record<string, Author>;

const mixkit = (slug: string, id: number) => `https://mixkit.co/free-stock-video/${slug}-${id}/`;

export const videos: Video[] = [
  {
    id: 'nature',
    title: '把周末交给山野与微风',
    description: '穿过草地，听风掠过树梢。给忙碌的生活留一点空白，去自然里重新呼吸。',
    category: '自然',
    author: authors.nature,
    src: '/media/nature.mp4',
    poster: '/media/covers/nature.jpg',
    duration: 23,
    views: 1286000,
    likes: 84200,
    favorites: 12600,
    shares: 3260,
    publishedAt: '2 天前',
    tags: ['自然风光', '治愈系', '周末去哪儿', '草地'],
    sourcePage: mixkit('countryside-meadow', 4075),
    sourceId: 4075,
    comments: [
      { id: 'n1', author: '晚风', initial: '晚', content: '看着这片绿色，心情一下子就安静下来了。', time: '1 天前', likes: 328 },
      { id: 'n2', author: '阿野', initial: '野', content: '求拍摄地！想在下个周末去露营。', time: '20 小时前', likes: 46 },
    ],
  },
  {
    id: 'food',
    title: '一碗酸奶水果，接住清晨的温柔',
    description: '燕麦、酸奶和新鲜水果，简单几步点亮早餐。好好吃饭，是每天最容易实现的浪漫。',
    category: '美食',
    author: authors.food,
    src: '/media/food.mp4',
    poster: '/media/covers/food.jpg',
    duration: 25,
    views: 968000,
    likes: 62800,
    favorites: 21300,
    shares: 1840,
    publishedAt: '5 小时前',
    tags: ['美食推荐', '早餐灵感', '酸奶碗', '健康生活'],
    sourcePage: mixkit('preparing-a-bowl-with-yogurt-and-fruit', 43925),
    sourceId: 43925,
    comments: [
      { id: 'f1', author: '橙子汽水', initial: '橙', content: '这个搭配看起来好清爽，明天早餐就复刻！', time: '3 小时前', likes: 89 },
      { id: 'f2', author: '小麦', initial: '麦', content: '原来早餐也可以这么有仪式感。', time: '1 小时前', likes: 21 },
    ],
  },
  {
    id: 'beauty',
    title: '睫毛精的秘密：三分钟卷翘功课',
    description: '从夹翘到定型，分享一个干净又持久的睫毛小技巧。日常妆容的精致感，就藏在这些细节里。',
    category: '美妆',
    author: authors.beauty,
    src: '/media/beauty.mp4',
    poster: '/media/covers/beauty.jpg',
    duration: 14,
    views: 754000,
    likes: 51600,
    favorites: 18900,
    shares: 2410,
    publishedAt: '昨天 18:30',
    tags: ['美妆护肤', '睫毛教程', '日常妆容', '变美技巧'],
    sourcePage: mixkit('woman-applying-mascara-in-her-eyes', 367),
    sourceId: 367,
    comments: [
      { id: 'b1', author: '蜜桃乌龙', initial: '蜜', content: '眼妆干净的关键终于找到了，码住慢慢练。', time: '8 小时前', likes: 156 },
      { id: 'b2', author: 'Luna', initial: 'L', content: '博主的手法好轻柔，新手也能看懂。', time: '6 小时前', likes: 32 },
    ],
  },
  {
    id: 'city',
    title: '夜色降临，城市开始流动',
    description: '楼宇、车灯与霓虹交织，换一个视角看熟悉的城市。',
    category: '城市',
    author: authors.city,
    src: '/media/city.mp4',
    poster: '/media/covers/city.jpg',
    duration: 14,
    views: 436000,
    likes: 28400,
    favorites: 5600,
    shares: 980,
    publishedAt: '3 天前',
    tags: ['城市夜景', '航拍', '都市'],
    sourcePage: mixkit('big-city-at-night-from-an-aerial-shot', 49878),
    sourceId: 49878,
    comments: [
      { id: 'c1', author: '夜行', initial: '夜', content: '这座城市的夜晚真的太有电影感了。', time: '2 天前', likes: 73 },
    ],
  },
  {
    id: 'travel',
    title: '沿着山路，去追一场日落',
    description: '车轮驶过蜿蜒的公路，远山和晚霞正在前方等候。',
    category: '旅行',
    author: authors.travel,
    src: '/media/travel.mp4',
    poster: '/media/covers/travel.jpg',
    duration: 50,
    views: 1820000,
    likes: 126000,
    favorites: 32800,
    shares: 6900,
    publishedAt: '1 周前',
    tags: ['旅行', '公路风景', '日落', '自驾'],
    sourcePage: mixkit('going-down-a-curved-highway-through-a-mountain-range', 41576),
    sourceId: 41576,
    comments: [
      { id: 't1', author: '山风', initial: '山', content: '已经加入自驾清单，希望今年能去一次。', time: '4 天前', likes: 211 },
    ],
  },
  {
    id: 'animals',
    title: '小猫咪的午后，只有慵懒和温柔',
    description: '在草地上打个滚，今天的任务是好好晒太阳。',
    category: '萌宠',
    author: authors.animals,
    src: '/media/animals.mp4',
    poster: '/media/covers/animals.jpg',
    duration: 9,
    views: 2460000,
    likes: 198000,
    favorites: 27400,
    shares: 12000,
    publishedAt: '1 周前',
    tags: ['萌宠', '猫咪', '治愈'],
    sourcePage: mixkit('white-cat-lying-among-the-grasses-seen-up-close', 22732),
    sourceId: 22732,
    comments: [
      { id: 'a1', author: '猫薄荷', initial: '猫', content: '这是我今天看过最可爱的一段！', time: '5 天前', likes: 502 },
    ],
  },
  {
    id: 'tech',
    title: '代码世界里的极简浪漫',
    description: '屏幕上跳动的字符，是创造者独有的诗歌。',
    category: '科技',
    author: authors.tech,
    src: '/media/tech.mp4',
    poster: '/media/covers/tech.jpg',
    duration: 11,
    views: 328000,
    likes: 19700,
    favorites: 8900,
    shares: 760,
    publishedAt: '4 天前',
    tags: ['科技', '编程', '程序员', '数字世界'],
    sourcePage: mixkit('programming-and-coding-new-technologies', 46635),
    sourceId: 46635,
    comments: [
      { id: 't2', author: 'Debug 君', initial: 'D', content: '键盘敲击声和代码画面，莫名很解压。', time: '3 天前', likes: 44 },
    ],
  },
  {
    id: 'coast',
    title: '海风、游艇与夏日的蓝',
    description: '把夏天的记忆留在海岸，让海风带走所有烦恼。',
    category: '旅行',
    author: authors.coast,
    src: '/media/coast.mp4',
    poster: '/media/covers/coast.jpg',
    duration: 10,
    views: 692000,
    likes: 45300,
    favorites: 9800,
    shares: 1520,
    publishedAt: '6 天前',
    tags: ['海景', '夏天', '旅行推荐', '游艇'],
    sourcePage: mixkit('beautiful-coast-with-motorboats-and-a-pier-seen-from-the', 5363),
    sourceId: 5363,
    comments: [
      { id: 'c2', author: '岛屿', initial: '岛', content: '海水的颜色也太治愈了，仿佛闻到了海风。', time: '4 天前', likes: 98 },
    ],
  },
];

export const categories = ['推荐', '自然', '美食', '美妆', '旅行', '城市', '萌宠', '科技'];

export const formatCount = (value: number) => {
  if (value >= 100000000) return `${(value / 100000000).toFixed(1)}亿`;
  if (value >= 10000) return `${(value / 10000).toFixed(1)}万`;
  return value.toLocaleString('zh-CN');
};

export const formatDuration = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
};
