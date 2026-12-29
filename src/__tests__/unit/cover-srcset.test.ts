import { expect, it } from 'vite-plus/test';
import { coverSrcset } from '@/lib/cover-srcset';

const COVER = '/_emdash/api/media/file/A.webp';

it('offers smaller covers on the live site, and never a larger one than the original', () => {
  expect(coverSrcset(COVER, 1000, 'mrugesh.dev')).toBe(
    [
      `/cdn-cgi/image/width=720,quality=80,format=auto,onerror=redirect${COVER} 720w`,
      `/cdn-cgi/image/width=900,quality=80,format=auto,onerror=redirect${COVER} 900w`,
      `/cdn-cgi/image/width=1000,quality=80,format=auto,onerror=redirect${COVER} 1000w`
    ].join(', ')
  );
});

it('keeps the full cover where Cloudflare cannot resize it', () => {
  expect(coverSrcset(COVER, 1600, 'localhost')).toBeUndefined();
  expect(coverSrcset(COVER, 1600, 'abc-portfolio.example.workers.dev')).toBeUndefined();
  expect(coverSrcset('https://example.com/a.webp', 1600, 'mrugesh.dev')).toBeUndefined();
  expect(coverSrcset(COVER, undefined, 'mrugesh.dev')).toBeUndefined();
});
