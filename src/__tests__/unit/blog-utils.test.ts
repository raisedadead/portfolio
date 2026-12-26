import { describe, expect, it } from 'vite-plus/test';
import { getAllTags, filterPostsByTag, getTagBySlug, getTierSpan, getAdjacentPosts } from '@/lib/blog-utils';
import type { BlogPost } from '@/types/blog';

const sequencedPost = (slug: string) => ({ data: { slug } });

const spans = (total: number) => Array.from({ length: total }, (_, index) => getTierSpan(index, total));

describe('Blog Utils', () => {
  const mockPosts: Array<BlogPost> = [
    {
      id: 'post-1',
      data: {
        slug: 'first-blog-post',
        title: 'First Blog Post',
        brief: 'This is the first post',
        content: { html: '<p>Content 1</p>' },
        author: { name: 'Author 1' },
        tags: [
          { name: 'TypeScript', slug: 'typescript' },
          { name: 'Tutorial', slug: 'tutorial' }
        ],
        publishedAt: new Date('2025-03-01'),
        readingTime: 5
      }
    },
    {
      id: 'post-2',
      data: {
        slug: 'second-blog-post',
        title: 'Second Blog Post',
        brief: 'This is the second post',
        content: { html: '<p>Content 2</p>' },
        author: { name: 'Author 2' },
        tags: [
          { name: 'React', slug: 'react' },
          { name: 'Tutorial', slug: 'tutorial' }
        ],
        publishedAt: new Date('2025-02-15'),
        readingTime: 8
      }
    },
    {
      id: 'post-3',
      data: {
        slug: 'third-blog-post',
        title: 'Third Blog Post',
        brief: 'This is the third post',
        content: { html: '<p>Content 3</p>' },
        author: { name: 'Author 3' },
        tags: [
          { name: 'TypeScript', slug: 'typescript' },
          { name: 'Advanced', slug: 'advanced' }
        ],
        publishedAt: new Date('2025-01-20'),
        readingTime: 6
      }
    }
  ];

  describe('getTierSpan', () => {
    it('repeats a splash panel, a strip of three, and an uneven strip of two', () => {
      const columns = spans(12).map((span) => /lg:col-span-(\d+)/.exec(span.className)?.[1]);
      expect(columns).toEqual(['12', '4', '4', '4', '7', '5', '12', '4', '4', '4', '5', '7']);
      expect(spans(12).flatMap((span, index) => (span.isSplash ? [index] : []))).toEqual([0, 6]);
    });

    it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 15])('fills every row when there are %i posts', (total) => {
      for (const [breakpoint, width] of [
        ['sm', 2],
        ['lg', 12]
      ] as const) {
        let filled = 0;
        for (const { className } of spans(total)) {
          const span = Number(new RegExp(`${breakpoint}:col-span-(\\d+)`).exec(className)?.[1] ?? 1);
          expect((filled % width) + span).toBeLessThanOrEqual(width);
          filled += span;
        }
        expect(filled % width).toBe(0);
      }
    });

    it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 15])(
      'gives both sides of a separator the same slant with %i posts',
      (total) => {
        const cuts = spans(total).map(({ className }) => ({
          end: /(?<!max-)(?:sm|lg):cut-end-(\w+)/.exec(className)?.[1],
          start: /(?<!max-)(?:sm|lg):cut-start-(\w+)/.exec(className)?.[1],
          bottom: /max-sm:cut-bottom-(\w+)/.exec(className)?.[1],
          top: /max-sm:cut-top-(\w+)/.exec(className)?.[1]
        }));
        cuts.forEach((cut, index) => {
          expect(cut.end).toBe(cuts[index + 1]?.start);
          expect(cut.bottom).toBe(cuts[index + 1]?.top);
        });
        expect(cuts[0].start).toBeUndefined();
        expect(cuts[0].top).toBeUndefined();
        expect(cuts.filter((cut) => cut.bottom)).toHaveLength(total - 1);
      }
    );
  });

  describe('getAllTags', () => {
    it('extracts all unique tags from posts', () => {
      const tags = getAllTags(mockPosts);
      const tagNames = tags.map((tag) => tag.name).sort();

      expect(tagNames).toEqual(['Advanced', 'React', 'Tutorial', 'TypeScript']);
    });

    it('removes duplicate tags across posts', () => {
      const postsWithDuplicates = [
        ...mockPosts,
        {
          ...mockPosts[0],
          id: 'post-4',
          data: {
            ...mockPosts[0].data,
            slug: 'duplicate-post',
            tags: [{ name: 'TypeScript', slug: 'typescript' }] // Duplicate
          }
        }
      ];

      const tags = getAllTags(postsWithDuplicates);
      const typescriptTags = tags.filter((tag) => tag.slug === 'typescript');
      expect(typescriptTags).toHaveLength(1);
    });

    it('sorts tags alphabetically by name', () => {
      const tags = getAllTags(mockPosts);
      const tagNames = tags.map((tag) => tag.name);

      expect(tagNames).toEqual(['Advanced', 'React', 'Tutorial', 'TypeScript']);
    });

    it('returns empty array for posts with no tags', () => {
      const postsWithoutTags: Array<BlogPost> = [
        {
          ...mockPosts[0],
          data: { ...mockPosts[0].data, tags: [] }
        }
      ];

      const tags = getAllTags(postsWithoutTags);
      expect(tags).toEqual([]);
    });

    it('handles empty posts array', () => {
      const tags = getAllTags([]);
      expect(tags).toEqual([]);
    });

    it('preserves tag structure', () => {
      const tags = getAllTags(mockPosts);
      const typescriptTag = tags.find((tag) => tag.slug === 'typescript');

      expect(typescriptTag).toEqual({
        name: 'TypeScript',
        slug: 'typescript'
      });
    });
  });

  describe('filterPostsByTag', () => {
    it('filters posts by tag slug correctly', () => {
      const typescriptPosts = filterPostsByTag(mockPosts, 'typescript');
      expect(typescriptPosts).toHaveLength(2);
      expect(typescriptPosts.map((p) => p.id)).toEqual(['post-1', 'post-3']);
    });

    it('returns single post for unique tag', () => {
      const reactPosts = filterPostsByTag(mockPosts, 'react');
      expect(reactPosts).toHaveLength(1);
      expect(reactPosts[0].id).toBe('post-2');
    });

    it('returns empty array for non-existent tag', () => {
      const nonexistentPosts = filterPostsByTag(mockPosts, 'nonexistent');
      expect(nonexistentPosts).toEqual([]);
    });

    it('returns all matching posts for shared tag', () => {
      const tutorialPosts = filterPostsByTag(mockPosts, 'tutorial');
      expect(tutorialPosts).toHaveLength(2);
      expect(tutorialPosts.map((p) => p.id).sort()).toEqual(['post-1', 'post-2']);
    });

    it('handles empty posts array', () => {
      const result = filterPostsByTag([], 'typescript');
      expect(result).toEqual([]);
    });

    it('preserves original post objects', () => {
      const typescriptPosts = filterPostsByTag(mockPosts, 'typescript');
      const originalPost = mockPosts.find((p) => p.id === 'post-1');
      const filteredPost = typescriptPosts.find((p) => p.id === 'post-1');

      expect(filteredPost).toEqual(originalPost);
    });
  });

  describe('getTagBySlug', () => {
    it('finds tag by slug correctly', () => {
      const tag = getTagBySlug(mockPosts, 'typescript');
      expect(tag).toEqual({
        name: 'TypeScript',
        slug: 'typescript'
      });
    });

    it('returns undefined for non-existent tag slug', () => {
      const tag = getTagBySlug(mockPosts, 'nonexistent');
      expect(tag).toBeUndefined();
    });

    it('handles empty posts array', () => {
      const tag = getTagBySlug([], 'typescript');
      expect(tag).toBeUndefined();
    });

    it('finds tag from posts with no matching tags', () => {
      const postsWithoutTypeScript = mockPosts.filter((p) => !p.data.tags.some((t) => t.slug === 'typescript'));
      const tag = getTagBySlug(postsWithoutTypeScript, 'typescript');
      expect(tag).toBeUndefined();
    });
  });

  describe('Integration Tests', () => {
    it('getAllTags and filterPostsByTag work together correctly', () => {
      const allTags = getAllTags(mockPosts);

      allTags.forEach((tag) => {
        const filteredPosts = filterPostsByTag(mockPosts, tag.slug);
        expect(filteredPosts.length).toBeGreaterThan(0);

        // Verify all filtered posts contain the tag
        filteredPosts.forEach((post) => {
          expect(post.data.tags.some((t) => t.slug === tag.slug)).toBe(true);
        });
      });
    });

    it('getTagBySlug returns tags that can be used with filterPostsByTag', () => {
      const tag = getTagBySlug(mockPosts, 'tutorial');
      expect(tag).toBeDefined();

      if (tag) {
        const filteredPosts = filterPostsByTag(mockPosts, tag.slug);
        expect(filteredPosts.length).toBeGreaterThan(0);
      }
    });

    it('tag extraction preserves slug-to-name mapping', () => {
      const allTags = getAllTags(mockPosts);
      const slugMap = new Map(allTags.map((tag) => [tag.slug, tag.name]));

      expect(slugMap.get('typescript')).toBe('TypeScript');
      expect(slugMap.get('react')).toBe('React');
      expect(slugMap.get('tutorial')).toBe('Tutorial');
      expect(slugMap.get('advanced')).toBe('Advanced');
    });
  });

  describe('getAdjacentPosts', () => {
    const newestFirst = [sequencedPost('d'), sequencedPost('c'), sequencedPost('b'), sequencedPost('a')];

    it('returns the next newer and older posts', () => {
      expect(getAdjacentPosts(newestFirst, 'c')).toEqual({ newer: newestFirst[0], older: newestFirst[2] });
    });

    it('leaves a side empty at either end of the list', () => {
      expect(getAdjacentPosts(newestFirst, 'd')).toEqual({ newer: undefined, older: newestFirst[1] });
      expect(getAdjacentPosts(newestFirst, 'a')).toEqual({ newer: newestFirst[2], older: undefined });
    });

    it('returns no neighbours for an unknown slug', () => {
      expect(getAdjacentPosts(newestFirst, 'missing')).toEqual({ newer: undefined, older: undefined });
    });
  });
});
