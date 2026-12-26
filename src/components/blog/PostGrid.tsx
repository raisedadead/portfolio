import { useMemo, useState } from 'react';
import { metrics } from '@sentry/astro';
import type { LightweightPost } from '@/types/blog';
import { filterPostsByTag, getTierSpan, getSharedTags } from '@/lib/blog-utils';
import LoadMoreButton from './LoadMoreButton';
import { PostCard } from './post-card';
import TagFilter from './TagFilter';

interface Props {
  posts: Array<LightweightPost>;
  initialCount?: number;
  postsPerLoad?: number;
  hasFilter?: boolean;
}

export default function PostGrid({ posts, initialCount = 6, postsPerLoad = 6, hasFilter = true }: Props) {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const sharedTags = useMemo(() => getSharedTags(posts), [posts]);
  const listedPosts = useMemo(() => (activeTag ? filterPostsByTag(posts, activeTag) : posts), [posts, activeTag]);
  const visiblePosts = listedPosts.slice(0, visibleCount);
  const scope = activeTag ? ` tagged #${activeTag}` : '';

  const handleLoadMore = () => {
    metrics.count('blog.load_more', 1, {
      attributes: { visible: String(visibleCount), total: String(listedPosts.length) }
    });

    setVisibleCount((prev) => Math.min(prev + postsPerLoad, listedPosts.length));
  };

  const handleTagToggle = (slug: string) => {
    setActiveTag((current) => (current === slug ? null : slug));
    setVisibleCount(initialCount);
  };

  return (
    <>
      {hasFilter && <TagFilter tags={sharedTags} activeTag={activeTag} onToggle={handleTagToggle} />}
      <p className='sr-only' role='status'>
        {`${listedPosts.length} ${listedPosts.length === 1 ? 'post' : 'posts'}${scope}`}
      </p>

      <div className='grid grid-cols-1 gap-(--gutter) sm:grid-cols-2 lg:grid-cols-12'>
        {visiblePosts.map((post, index) => {
          const span = getTierSpan(index, visiblePosts.length);
          const isInitial = index < initialCount;
          const order = isInitial ? index : (index - initialCount) % postsPerLoad;

          return (
            <PostCard
              key={post.id}
              post={post}
              heading='h2'
              isSplash={span.isSplash}
              index={index}
              isPriority={index === 0}
              className={`${isInitial ? 'card-in' : 'card-in-late'} ${span.className}`}
              style={{ '--card-delay': `${order * 60}ms` }}
            />
          );
        })}
      </div>

      <LoadMoreButton
        totalPosts={listedPosts.length}
        visiblePosts={visiblePosts.length}
        postsPerLoad={postsPerLoad}
        scope={scope}
        onLoadMore={handleLoadMore}
      />
    </>
  );
}
