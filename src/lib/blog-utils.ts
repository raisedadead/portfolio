import type { PostWithTags, Tag } from '@/types/blog';

type TierSpan = {
  className: string;
  isSplash: boolean;
};

const TIERS = [1, 3, 2];
const CYCLE = TIERS.reduce((sum, size) => sum + size, 0);

/* `fwd` leans like a slash and `back` like a backslash. Both sides of a separator lean the same way. */
const SPLASH = ['sm:col-span-2 lg:col-span-12'];
const THREE = [
  'lg:col-span-4 sm:cut-end-fwd',
  'lg:col-span-4 sm:cut-start-fwd lg:cut-end-back',
  'sm:col-span-2 lg:col-span-4 lg:cut-start-back'
];
const WIDE_FIRST = ['lg:col-span-7 sm:cut-end-back', 'lg:col-span-5 sm:cut-start-back'];
const WIDE_LAST = ['lg:col-span-5 sm:cut-end-fwd', 'lg:col-span-7 sm:cut-start-fwd'];

/* On a phone the panels stack, so the separators between them tilt instead. */
const STACK_BOTTOM = ['max-sm:cut-bottom-rise', 'max-sm:cut-bottom-fall'];
const STACK_TOP = ['max-sm:cut-top-rise', 'max-sm:cut-top-fall'];

const panelsFor = (filled: number, cycle: number): Array<string> => {
  if (filled === 1) {
    return SPLASH;
  }
  if (filled === 3) {
    return THREE;
  }
  return cycle % 2 === 0 ? WIDE_FIRST : WIDE_LAST;
};

/**
 * Lays posts out in comic strips with slanted separators: a splash panel, a strip of three, then a strip of two.
 * The panels of a short last strip widen, so no row has a hole.
 */
export function getTierSpan(index: number, total: number): TierSpan {
  const cycle = Math.floor(index / CYCLE);
  const stack = [index > 0 ? STACK_TOP[(index - 1) % 2] : '', index < total - 1 ? STACK_BOTTOM[index % 2] : ''];
  let start = cycle * CYCLE;
  let panels = SPLASH;
  for (const size of TIERS) {
    if (index < start + size) {
      panels = panelsFor(Math.min(size, total - start), cycle);
      break;
    }
    start += size;
  }
  return { className: [panels[index - start], ...stack].filter(Boolean).join(' '), isSplash: panels === SPLASH };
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
