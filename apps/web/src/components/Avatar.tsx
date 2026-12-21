import { BadgeCheck } from 'lucide-react';
import type { Author } from '../data/videos';

interface AvatarProps {
  author: Author;
  size?: 'sm' | 'md' | 'lg';
  verified?: boolean;
}

export function Avatar({ author, size = 'md', verified = false }: AvatarProps) {
  return (
    <span className={`avatar avatar-${size}`} style={{ background: author.gradient }}>
      {author.initial}
      {verified && author.verified && <BadgeCheck className="avatar-verified" aria-label="优质创作者" />}
    </span>
  );
}
