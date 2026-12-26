import { useEffect, useRef } from 'react';

interface BlogLoadMoreProps {
  totalPosts: number;
  visiblePosts: number;
  postsPerLoad: number;
  scope: string;
  onLoadMore: () => void;
}

export default function BlogLoadMore({ totalPosts, visiblePosts, postsPerLoad, scope, onLoadMore }: BlogLoadMoreProps) {
  const noun = totalPosts === 1 ? 'post' : 'posts';
  const hasMore = visiblePosts < totalPosts;
  const loadedRef = useRef(false);
  const endRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!loadedRef.current) {
      return;
    }
    loadedRef.current = false;
    if (!hasMore) {
      endRef.current?.focus();
    }
  }, [visiblePosts, totalPosts, hasMore]);

  const handleLoadMore = () => {
    loadedRef.current = true;
    onLoadMore();
  };

  return (
    <div className='flex flex-col items-center gap-3 py-6'>
      {hasMore ? (
        <>
          <p className='caption-box px-3 py-1 text-center'>
            Showing {visiblePosts} of {totalPosts}
            {scope}
          </p>
          <button
            type='button'
            onClick={handleLoadMore}
            className='comic-button comic-button-lg w-full sm:w-auto sm:min-w-70'
          >
            <span>Load {Math.min(postsPerLoad, totalPosts - visiblePosts)} more</span>
            <span aria-hidden='true'>↓</span>
          </button>
        </>
      ) : (
        <p ref={endRef} tabIndex={-1} className='caption-box px-3 py-1 text-center outline-none'>
          That&apos;s all {totalPosts} {noun}
          {scope}.
        </p>
      )}
    </div>
  );
}
