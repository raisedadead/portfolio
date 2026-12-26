import type { PostWithTags, Tag } from '@/types/blog';

type TierSpan = {
  className: string;
  isSplash: boolean;
};

const TIERS = [1, 3, 2];
const CYCLE = TIERS.reduce((sum, size) => sum + size, 0);
const SPLASH: TierSpan = { className: 'sm:col-span-2 lg:col-span-6', isSplash: true };

const spanInTier = (position: number, filled: number): TierSpan => {
  if (filled === 1) {
    return SPLASH;
  }
  if (filled === 2) {
    return { className: 'lg:col-span-3', isSplash: false };
  }
  return { className: position === 2 ? 'sm:col-span-2 lg:col-span-2' : 'lg:col-span-2', isSplash: false };
};

/**
 * Lays posts out like a comic page: a splash panel, a tier of three, then a tier of two.
 * The panels of a short last tier widen, so no row has a hole.
 */
export function getTierSpan(index: number, total: number): TierSpan {
  let start = index - (index % CYCLE);
  for (const size of TIERS) {
    if (index < start + size) {
      return spanInTier(index - start, Math.min(size, total - start));
    }
    start += size;
  }
  return SPLASH;
}

/**
 * Extracts all unique tags from a collection of blog posts
 * @param posts - Array of blog posts (works with BlogPost or LightweightPost)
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
 * @param posts - Array of blog posts (works with BlogPost or LightweightPost)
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
 * @param posts - Array of blog posts (works with BlogPost or LightweightPost)
 * @param tagSlug - The tag slug to filter by
 * @returns Array of posts that contain the specified tag
 */
export function filterPostsByTag<T extends PostWithTags>(posts: Array<T>, tagSlug: string): Array<T> {
  return posts.filter((post) => post.data.tags.some((tag) => tag.slug === tagSlug));
}

/**
 * Gets the tag object by slug from a collection of posts
 * @param posts - Array of blog posts (works with BlogPost or LightweightPost)
 * @param tagSlug - The tag slug to find
 * @returns The tag object if found, undefined otherwise
 */
export function getTagBySlug(posts: Array<PostWithTags>, tagSlug: string): Tag | undefined {
  const allTags = getAllTags(posts);
  return allTags.find((tag) => tag.slug === tagSlug);
}
