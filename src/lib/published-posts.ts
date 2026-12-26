import { getEmDashCollection } from 'emdash';
import { normalizeEmdashPosts } from '@/lib/emdash-posts';

/** Throws when the read fails: an error page is never cached, but a page with no posts is. */
export async function getPublishedPosts() {
  const { entries, error } = await getEmDashCollection('posts', { status: 'published' });
  if (error) {
    throw error;
  }
  return normalizeEmdashPosts(entries);
}
