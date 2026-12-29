import { getEmDashCollection } from 'emdash';
import { describe, expect, it, vi } from 'vite-plus/test';
import { getPublishedPosts } from '@/lib/published-posts';

vi.mock('emdash', () => ({ getEmDashCollection: vi.fn() }));

describe('getPublishedPosts', () => {
  it('throws when the read fails, so that an empty page is not cached', async () => {
    const error = new Error('D1 is unavailable');
    vi.mocked(getEmDashCollection).mockResolvedValue({ entries: [], error, cacheHint: {} });

    await expect(getPublishedPosts({ hostname: 'localhost' })).rejects.toBe(error);
  });
});
