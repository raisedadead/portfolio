import { SoundBurst } from '@/components/comic/burst';
import { useEffect, useRef } from 'react';

interface BlogLoadMoreProps {
  totalPosts: number;
  visiblePosts: number;
  postsPerLoad: number;
  scope: string;
  onLoadMore: () => void;
}

export default function BlogLoadMore({ totalPosts, visiblePosts, postsPerLoad, scope, onLoadMore }: BlogLoadMoreProps) {
  const batch = Math.min(postsPerLoad, totalPosts - visiblePosts);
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
          <button type='button' onClick={handleLoadMore} className='sound-button comic-focus h-34 w-60 max-w-full'>
            <SoundBurst />
            <b className='text-[2.5rem]'>More!</b> <small>{batch === 1 ? '1 more post' : `${batch} more posts`}</small>
          </button>
        </>
      ) : (
        <p ref={endRef} tabIndex={-1} className='caption-box px-3 py-1 text-center outline-none'>
          {totalPosts === 1 ? "That's the only post" : `That's all ${totalPosts} posts`}
          {scope}.
        </p>
      )}
    </div>
  );
}
