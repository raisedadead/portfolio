import { describe, expect, it } from 'vite-plus/test';
import {
  filterPostsByTag,
  getAdjacentPosts,
  getAllTags,
  getSharedTags,
  getTagBySlug,
  getTagsWithCount,
  getTierSpan
} from '@/lib/blog-utils';

const taggedPost = (id: string, ...names: Array<string>) => ({
  id,
  data: { slug: id, tags: names.map((name) => ({ name, slug: name.toLowerCase() })) }
});

const posts = [
  taggedPost('d', 'Zsh', 'Git', 'Cli'),
  taggedPost('c', 'Zsh', 'Cli'),
  taggedPost('b', 'Zsh', 'Docker', 'Git'),
  taggedPost('a')
];

const TOTALS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 15];
const spans = (total: number) => Array.from({ length: total }, (_, index) => getTierSpan(index, total));

describe('getTierSpan', () => {
  it('fills every row, whatever the number of posts', () => {
    for (const total of TOTALS) {
      for (const [breakpoint, width] of [
        ['sm', 2],
        ['lg', 12]
      ] as const) {
        let filled = 0;
        for (const className of spans(total)) {
          const span = Number(new RegExp(`${breakpoint}:col-span-(\\d+)`).exec(className)?.[1] ?? 1);
          expect((filled % width) + span, `${total} posts at ${breakpoint}`).toBeLessThanOrEqual(width);
          filled += span;
        }
        expect(filled % width, `${total} posts at ${breakpoint}`).toBe(0);
      }
    }
  });

  it('gives both sides of a separator the same slant', () => {
    for (const total of TOTALS) {
      const cuts = spans(total).map((className) => ({
        end: /(?<!max-)(?:sm|lg):cut-end-(\w+)/.exec(className)?.[1],
        start: /(?<!max-)(?:sm|lg):cut-start-(\w+)/.exec(className)?.[1],
        bottom: /max-sm:cut-bottom-(\w+)/.exec(className)?.[1],
        top: /max-sm:cut-top-(\w+)/.exec(className)?.[1]
      }));
      for (const [index, cut] of cuts.entries()) {
        expect(cut.end, `${total} posts`).toBe(cuts[index + 1]?.start);
        expect(cut.bottom, `${total} posts`).toBe(cuts[index + 1]?.top);
      }
      expect(cuts[0].start).toBeUndefined();
      expect(cuts[0].top).toBeUndefined();
      expect(cuts.filter((cut) => cut.bottom)).toHaveLength(total - 1);
    }
  });
});

describe('tags', () => {
  it('lists each tag once, by name', () => {
    expect(getAllTags(posts).map(({ slug }) => slug)).toEqual(['cli', 'docker', 'git', 'zsh']);
  });

  it('counts the posts of each tag', () => {
    expect(getTagsWithCount(posts)).toEqual([
      { name: 'Cli', slug: 'cli', count: 2 },
      { name: 'Docker', slug: 'docker', count: 1 },
      { name: 'Git', slug: 'git', count: 2 },
      { name: 'Zsh', slug: 'zsh', count: 3 }
    ]);
  });

  it('keeps the tags of two or more posts for the filter, most used first, then by name', () => {
    expect(getSharedTags(posts).map(({ slug }) => slug)).toEqual(['zsh', 'cli', 'git']);
  });

  it('finds the posts of a tag', () => {
    expect(filterPostsByTag(posts, 'git').map(({ id }) => id)).toEqual(['d', 'b']);
    expect(filterPostsByTag(posts, 'missing')).toEqual([]);
  });

  it('finds a tag by its slug', () => {
    expect(getTagBySlug(posts, 'git')).toEqual({ name: 'Git', slug: 'git' });
    expect(getTagBySlug(posts, 'missing')).toBeUndefined();
  });
});

describe('getAdjacentPosts', () => {
  it('returns the next newer and older posts', () => {
    expect(getAdjacentPosts(posts, 'c')).toEqual({ newer: posts[0], older: posts[2] });
  });

  it('leaves a side empty at either end of the list', () => {
    expect(getAdjacentPosts(posts, 'd')).toEqual({ newer: undefined, older: posts[1] });
    expect(getAdjacentPosts(posts, 'a')).toEqual({ newer: posts[2], older: undefined });
  });

  it('returns no neighbours for an unknown slug', () => {
    expect(getAdjacentPosts(posts, 'missing')).toEqual({ newer: undefined, older: undefined });
  });
});
