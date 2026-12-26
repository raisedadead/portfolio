import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { COVER_ROUTE, localCover } from '@/lib/feed-covers';

const SOURCE = 'https://cdn.example.com/cover.png';

describe('localCover', () => {
  let publicDir: string;

  beforeEach(async () => {
    publicDir = await mkdtemp(path.join(tmpdir(), 'covers-'));
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(publicDir, { recursive: true, force: true });
  });

  it('writes a resized WebP file', async () => {
    const png = await sharp({ create: { width: 2560, height: 1440, channels: 3, background: '#f80' } })
      .png()
      .toBuffer();
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(new Uint8Array(png))));

    const cover = await localCover(SOURCE, publicDir, vi.fn());

    expect(cover).toMatchObject({ width: 1280, height: 720 });
    expect(cover?.url).toMatch(new RegExp(`^${COVER_ROUTE}/[0-9a-f]{16}\\.webp$`));
    const file = await readFile(path.join(publicDir, cover?.url ?? ''));
    expect((await sharp(file).metadata()).format).toBe('webp');
  });

  it('keeps the original cover when the download fails', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 503 })));
    const warn = vi.fn();

    expect(await localCover(SOURCE, publicDir, warn)).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 503'));
  });

  it('rejects an SVG and a URL that is not https', async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>';
    const fetchStub = vi.fn(() => Promise.resolve(new Response(svg)));
    vi.stubGlobal('fetch', fetchStub);

    expect(await localCover(SOURCE, publicDir, vi.fn())).toBeNull();
    expect(await localCover('http://cdn.example.com/cover.png', publicDir, vi.fn())).toBeNull();
    expect(fetchStub).toHaveBeenCalledOnce();
  });
});
