import { Bookmark, Compass, Home, Radio, UserRound } from 'lucide-react';
import type { View } from '../types';

const items = [
  { view: 'home' as const, label: '首页', icon: Home },
  { view: 'discover' as const, label: '发现', icon: Compass },
  { view: 'following' as const, label: '关注', icon: Radio },
  { view: 'favorites' as const, label: '收藏', icon: Bookmark },
  { view: 'profile' as const, label: '我的', icon: UserRound },
];

export function MobileNav({ view, onNavigate }: { view: View; onNavigate: (view: View) => void }) {
  return (
    <nav className="mobile-nav" aria-label="移动端导航">
      {items.map(({ view: target, label, icon: Icon }) => (
        <button
          key={target}
          className={view === target ? 'active' : ''}
          onClick={() => onNavigate(target)}
          aria-current={view === target ? 'page' : undefined}
        >
          <Icon size={21} strokeWidth={view === target ? 2.4 : 1.8} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
