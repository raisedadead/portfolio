import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { metrics } from '@sentry/astro';
import { Input } from '@/components/forms/input';
import type { LightweightPost } from '@/types/blog';

interface Props {
  posts: Array<LightweightPost>;
}

export default function BlogSearch({ posts }: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter posts based on search query
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) {
      return [];
    }

    const lowerQuery = searchQuery.toLowerCase();

    return posts
      .filter((post) => {
        const titleMatch = post.data.title.toLowerCase().includes(lowerQuery);
        const briefMatch = post.data.brief.toLowerCase().includes(lowerQuery);
        const tagMatch = post.data.tags.some((tag) => tag.name.toLowerCase().includes(lowerQuery));

        return titleMatch || briefMatch || tagMatch;
      })
      .slice(0, 8); // Limit to 8 results
  }, [searchQuery, posts]);

  // Track search queries (debounced)
  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const trackSearch = useCallback((resultCount: number) => {
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      metrics.count('blog.search', 1, {
        attributes: { has_results: String(resultCount > 0) }
      });
      metrics.distribution('blog.search.result_count', resultCount);
    }, 500);
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      trackSearch(filteredPosts.length);
    }
  }, [searchQuery, filteredPosts.length, trackSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !event.composedPath().includes(searchRef.current)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filteredPosts.length === 0) {
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev < filteredPosts.length - 1 ? prev + 1 : prev));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          const post = filteredPosts[selectedIndex];
          const isExternal = post.data.source === 'freecodecamp' && post.data.externalUrl;
          const url = isExternal ? post.data.externalUrl : `/blog/${post.data.slug}`;
          if (isExternal) {
            window.open(url, '_blank', 'noopener,noreferrer');
          } else {
            // Programmatically click the selected anchor for keyboard navigation
            const selectedLink = document.querySelector<HTMLAnchorElement>(`[data-astro-prefetch][href="${url}"]`);
            selectedLink?.click();
          }
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setIsOpen(true);
    setSelectedIndex(-1);
  };

  const handleResultClick = () => {
    metrics.count('blog.search.click', 1);
    setIsOpen(false);
    setSelectedIndex(-1);
    setSearchQuery('');
  };

  const showResults = isOpen && searchQuery.trim() !== '' && filteredPosts.length > 0;

  return (
    <div ref={searchRef} className='relative mb-2.5'>
      {/* Search Input */}
      <div className='relative'>
        <label htmlFor='blog-search-input' className='sr-only'>
          Search blog posts
        </label>
        <Input
          ref={inputRef}
          id='blog-search-input'
          type='search'
          placeholder='Search posts by title, content, or tags...'
          value={searchQuery}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => searchQuery.trim() && setIsOpen(true)}
          aria-label='Search blog posts by title, content, or tags'
          aria-autocomplete='list'
          aria-controls={showResults ? 'search-results' : undefined}
          aria-activedescendant={showResults && selectedIndex >= 0 ? `search-result-${selectedIndex}` : undefined}
          className='w-full px-4 py-3 pl-12 text-ink placeholder-ink-soft'
        />
        <svg
          className='absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-ink-soft'
          fill='none'
          stroke='currentColor'
          viewBox='0 0 24 24'
        >
          <path
            strokeLinecap='round'
            strokeLinejoin='round'
            strokeWidth={2}
            d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z'
          />
        </svg>
      </div>

      {/* Dropdown Results */}
      {isOpen && searchQuery.trim() && (
        <div className='absolute z-50 mt-2 w-full border-3 border-ink bg-white'>
          {filteredPosts.length > 0 ? (
            <div id='search-results' role='listbox' aria-label='Search results' className='max-h-96 overflow-y-auto'>
              {filteredPosts.map((post, index) => {
                const isExternal = post.data.source === 'freecodecamp' && post.data.externalUrl;
                const url = isExternal ? post.data.externalUrl : `/blog/${post.data.slug}`;
                const linkProps = isExternal
                  ? { target: '_blank' as const, rel: 'noopener noreferrer' }
                  : { 'data-astro-prefetch': 'hover' as const };

                return (
                  <div
                    key={post.id}
                    className='border-b-2 border-ink last:border-b-0'
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <a
                      href={url}
                      {...linkProps}
                      id={`search-result-${index}`}
                      role='option'
                      aria-selected={index === selectedIndex}
                      className={`block cursor-pointer p-4 no-underline transition-all duration-100 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-hero-blue ${
                        index === selectedIndex ? 'bg-hero-yellow' : 'hover:bg-caption'
                      }`}
                      onClick={handleResultClick}
                    >
                      <div className='mb-1 flex items-center gap-2'>
                        <span className='font-bold text-ink'>{post.data.title}</span>
                        {isExternal && (
                          <span className='lettering shrink-0 border-2 border-ink bg-hero-cyan px-1.5 py-0.5 text-xs text-ink'>
                            freeCodeCamp
                          </span>
                        )}
                      </div>
                      <p className='mb-2 line-clamp-2 text-sm text-ink-soft'>{post.data.brief}</p>
                      <div className='flex flex-wrap gap-2'>
                        {post.data.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag.slug}
                            className='lettering border-2 border-ink bg-caption px-2 py-0.5 text-xs text-ink'
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </a>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className='p-6 text-center text-ink-soft'>No posts match your search</div>
          )}
        </div>
      )}
    </div>
  );
}
