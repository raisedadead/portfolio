import { expect, test } from '@playwright/test';

const POST = '/blog/how-to-quickly-remove-multiple-entries-from-the-ssh-knownhosts-file';

test.describe('Route cache', () => {
  for (const [route, tag] of [
    ['/', 'posts'],
    ['/story', 'all'],
    ['/blog', 'posts'],
    [POST, 'posts'],
    ['/blog/tags', 'posts'],
    ['/blog/tags/testing', 'posts'],
    ['/sitemap.xml', 'posts']
  ]) {
    test(`${route} is cached and tagged for purges`, async ({ request }) => {
      const headers = (await request.get(route)).headers();
      expect(headers['cloudflare-cdn-cache-control']).toContain('max-age=3600');
      expect(headers['cache-tag']?.split(',')).toContain(tag);
    });
  }

  for (const route of ['/api/health', '/robots.txt', '/_emdash/admin']) {
    test(`${route} is not cached`, async ({ request }) => {
      const headers = (await request.get(route, { maxRedirects: 0 })).headers();
      expect(headers['cloudflare-cdn-cache-control']).toBe('no-store');
    });
  }

  for (const query of ['_preview=invalid', '_edit']) {
    test(`a post with ?${query} is not cached`, async ({ request }) => {
      const headers = (await request.get(`${POST}?${query}`, { maxRedirects: 0 })).headers();
      expect(headers['cloudflare-cdn-cache-control']).toBe('no-store');
    });
  }
});
