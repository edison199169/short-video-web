import { categories } from '../data/videos';

interface CategoryTabsProps {
  active: string;
  onChange: (category: string) => void;
  showAll?: boolean;
}

export function CategoryTabs({ active, onChange, showAll = false }: CategoryTabsProps) {
  const items = showAll ? ['全部', ...categories.slice(1)] : categories;
  return (
    <div className="category-tabs" role="tablist" aria-label="视频分类">
      {items.map((category) => {
        const value = showAll && category === '全部' ? '推荐' : category;
        return (
          <button
            key={category}
            role="tab"
            aria-selected={active === value}
            className={active === value ? 'active' : ''}
            onClick={() => onChange(value)}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}
