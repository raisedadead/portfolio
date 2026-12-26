import { useLayoutEffect, useRef, useState } from 'react';
import type { TagWithCount } from '@/lib/blog-utils';

interface Props {
  tags: Array<TagWithCount>;
  tagTotal: number;
  activeTag: string | null;
  onToggle: (slug: string) => void;
}

export default function TagFilter({ tags, tagTotal, activeTag, onToggle }: Props) {
  const groupRef = useRef<HTMLDivElement>(null);
  const [firstRowCount, setFirstRowCount] = useState(tags.length);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) {
      return;
    }
    const measure = () => {
      const chips = [...group.querySelectorAll<HTMLElement>(':scope > *')];
      const firstTop = chips[0]?.offsetTop ?? 0;
      setFirstRowCount(chips.filter((chip) => chip.offsetTop === firstTop).length);
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(group);
    return () => resizeObserver.disconnect();
  }, [tags]);

  if (tags.length === 0) {
    return null;
  }

  return (
    <section aria-label='Filter posts by topic' className='panel mb-(--gutter) flex px-3 py-1 items-center gap-3'>
      <span id='blog-topics-label' className='hidden shrink-0 font-display text-lg text-ink sm:inline'>
        Topics
      </span>
      <div
        ref={groupRef}
        role='group'
        aria-labelledby='blog-topics-label'
        className='flex h-12 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-12 overflow-hidden p-1.5'
      >
        {tags.map((tag, index) => (
          <button
            key={tag.slug}
            type='button'
            aria-pressed={activeTag === tag.slug}
            onClick={() => onToggle(tag.slug)}
            className={`chip comic-focus shrink-0 cursor-pointer bg-caption transition-colors duration-100 hover:bg-brand-mint aria-pressed:bg-ink aria-pressed:text-brand-orange ${index < firstRowCount ? '' : 'invisible'}`}
          >
            {`#${tag.slug}`}
            <span className='opacity-75'>{tag.count}</span>
            {activeTag === tag.slug && <span aria-hidden='true'>×</span>}
          </button>
        ))}
      </div>
      <a href='/blog/tags' className='comic-link comic-focus shrink-0 font-display text-lg'>
        All {tagTotal} tags <span aria-hidden='true'>→</span>
      </a>
    </section>
  );
}
