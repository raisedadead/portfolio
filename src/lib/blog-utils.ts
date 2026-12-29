import type { GridPost, LightweightPost, PostWithTags, SearchPost, Tag } from '@/types/blog';

const STRIP = 3;

/* `fwd` leans like a slash and `back` like a backslash. Both sides of a separator lean the same way. */
const FULL = ['sm:col-span-2 lg:col-span-12 lg:[--card-height:32rem]'];
const PAIR = ['lg:col-span-7 sm:cut-end-back', 'lg:col-span-5 sm:cut-start-back'];
const PAIR_FLIPPED = ['lg:col-span-5 sm:cut-end-fwd', 'lg:col-span-7 sm:cut-start-fwd'];
const THREE = [
  'lg:col-span-4 sm:cut-end-fwd',
  'lg:col-span-4 sm:cut-start-fwd lg:cut-end-back',
  'sm:col-span-2 lg:col-span-4 lg:cut-start-back'
];
const THREE_FLIPPED = [
  'lg:col-span-4 sm:cut-end-back',
  'lg:col-span-4 sm:cut-start-back lg:cut-end-fwd',
  'sm:col-span-2 lg:col-span-4 lg:cut-start-fwd'
];

/* On a phone the panels stack, so the separators between them tilt instead. */
const STACK_BOTTOM = ['max-sm:cut-bottom-rise', 'max-sm:cut-bottom-fall'];
const STACK_TOP = ['max-sm:cut-top-rise', 'max-sm:cut-top-fall'];

const panelFor = (index: number, total: number): string => {
  if (total === 1) {
    return FULL[0];
  }
  const rest = total % STRIP;
  const pairs = rest === 0 ? 0 : STRIP - rest;
  const firstInPair = total - pairs * 2;
  if (index >= firstInPair) {
    const place = index - firstInPair;
    return (place < 2 ? PAIR : PAIR_FLIPPED)[place % 2];
  }
  return (Math.floor(index / STRIP) % 2 === 0 ? THREE : THREE_FLIPPED)[index % STRIP];
};

/**
 * Lays posts out in comic strips of three, one panel per post, with slanted separators.
 * Pairs fill the end when the posts do not divide by three, so no row has a hole.
 */
export function getTierSpan(index: number, total: number): string {
  const top = index > 0 ? STACK_TOP[(index - 1) % 2] : '';
  const bottom = index < total - 1 ? STACK_BOTTOM[index % 2] : '';
  return [panelFor(index, total), top, bottom].filter(Boolean).join(' ');
}

/** The `sizes` of the cover in that panel. A cover can be wider than its panel, because it fills the height too. */
export function getCoverSizes(index: number, total: number): string {
  const panel = panelFor(index, total);
  const wide = 'min(78rem, 93vw)';
  let desktop = '34rem';
  if (panel.includes('lg:col-span-12')) {
    desktop = wide;
  } else if (panel.includes('lg:col-span-7')) {
    desktop = '45rem';
  }
  const tablet = panel.includes('sm:col-span-2') ? wide : '34rem';
  return `(min-width: 64rem) ${desktop}, (min-width: 40rem) ${tablet}, max(28rem, 93vw)`;
}

/**
 * Extracts all unique tags from a collection of blog posts
 * @param posts - Array of blog posts
 * @returns Array of unique tags sorted by name
 */
export function getAllTags(posts: Array<PostWithTags>): Array<Tag> {
  const tagMap = new Map<string, Tag>();

  posts.forEach((post) => {
    post.data.tags.forEach((tag) => {
      if (!tagMap.has(tag.slug)) {
        tagMap.set(tag.slug, tag);
      }
    });
  });

  return Array.from(tagMap.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Tag with post count for performance optimization
 */
export interface TagWithCount extends Tag {
  count: number;
}

/**
 * Gets all unique tags with their post counts in a single pass
 * @param posts - Array of blog posts
 * @returns Array of tags with counts, sorted by name
 */
export function getTagsWithCount(posts: Array<PostWithTags>): Array<TagWithCount> {
  const tagCountMap = new Map<string, { tag: Tag; count: number }>();

  posts.forEach((post) => {
    post.data.tags.forEach((tag) => {
      const existing = tagCountMap.get(tag.slug);
      if (existing) {
        existing.count++;
      } else {
        tagCountMap.set(tag.slug, { tag, count: 1 });
      }
    });
  });

  return Array.from(tagCountMap.values())
    .map(({ tag, count }) => ({ ...tag, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

interface SequencedPost {
  data: { slug: string };
}

export interface AdjacentPosts<T> {
  newer?: T;
  older?: T;
}

export function getAdjacentPosts<T extends SequencedPost>(
  newestFirst: ReadonlyArray<T>,
  slug: string
): AdjacentPosts<T> {
  const index = newestFirst.findIndex((post) => post.data.slug === slug);
  if (index === -1) {
    return { newer: undefined, older: undefined };
  }
  return { newer: newestFirst[index - 1], older: newestFirst[index + 1] };
}

export function getSharedTags(posts: Array<PostWithTags>): Array<TagWithCount> {
  return getTagsWithCount(posts)
    .filter((tag) => tag.count > 1)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * Filters blog posts by a specific tag slug
 * @param posts - Array of blog posts
 * @param tagSlug - The tag slug to filter by
 * @returns Array of posts that contain the specified tag
 */
export function filterPostsByTag<T extends PostWithTags>(posts: Array<T>, tagSlug: string): Array<T> {
  return posts.filter((post) => post.data.tags.some((tag) => tag.slug === tagSlug));
}

/**
 * Gets the tag object by slug from a collection of posts
 * @param posts - Array of blog posts
 * @param tagSlug - The tag slug to find
 * @returns The tag object if found, undefined otherwise
 */
export function getTagBySlug(posts: Array<PostWithTags>, tagSlug: string): Tag | undefined {
  const allTags = getAllTags(posts);
  return allTags.find((tag) => tag.slug === tagSlug);
}

export const forSearch = ({
  id,
  data: { slug, title, brief, tags, source, externalUrl }
}: LightweightPost): SearchPost => ({
  id,
  data: { slug, title, brief, tags, source, externalUrl }
});

export const forGrid = ({ id, data: { brief: _, ...data } }: LightweightPost): GridPost => ({ id, data });
