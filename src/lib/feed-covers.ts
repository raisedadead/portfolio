import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Loader } from 'astro/loaders';
import sharp from 'sharp';

const COVER_WIDTH = 1280;
const FETCH_TIMEOUT_MS = 20_000;
const MAX_BYTES = 20_000_000;
const MAX_PIXELS = 50_000_000;
const RASTER_FORMATS = new Set(['avif', 'gif', 'heif', 'jpeg', 'png', 'webp']);

export const COVER_ROUTE = '/images/freecodecamp';

interface FeedData {
  media?: Array<{ url?: string }>;
}

async function download(source: string): Promise<Uint8Array> {
  const response = await fetch(source, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  const body: ReadableStream<Uint8Array> | null = response.body;
  if (!response.ok || !body) {
    throw new Error(`HTTP ${response.status}`);
  }
  const chunks: Array<Uint8Array> = [];
  let size = 0;
  for await (const chunk of body) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) {
      throw new Error(`larger than ${MAX_BYTES} bytes`);
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function saveCover(source: string, publicDir: string) {
  if (new URL(source).protocol !== 'https:') {
    throw new Error('not an https URL');
  }
  const original = sharp(await download(source), { limitInputPixels: MAX_PIXELS });
  const { format } = await original.metadata();
  if (!RASTER_FORMATS.has(format)) {
    throw new Error(`unsupported format ${format}`);
  }
  const { data, info } = await original
    .resize({ width: COVER_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  const url = `${COVER_ROUTE}/${createHash('sha256').update(source).digest('hex').slice(0, 16)}.webp`;
  const file = path.join(publicDir, url);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return { url, title: null, width: info.width, height: info.height };
}

/** Returns the optimized cover, or `null` when the original URL has to stay in use. */
export async function localCover(source: string, publicDir: string, warn: (message: string) => void) {
  try {
    return await saveCover(source, publicDir);
  } catch (error) {
    warn(`Kept the original cover ${source}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

/**
 * Wraps a feed loader so that each cover is a small WebP file in `public/`.
 * A cover that cannot be fetched keeps its original URL, so a CDN problem does not stop a build.
 */
export function withLocalCovers(loader: Loader, publicDir = 'public'): Loader {
  return {
    ...loader,
    load: async (context) => {
      await loader.load(context);
      const { logger, store } = context;
      await Promise.all(
        store.entries().map(async ([id, entry]) => {
          const data: FeedData = entry.data;
          const source = data.media?.[0]?.url;
          if (source) {
            const image = await localCover(source, publicDir, (message) => logger.warn(message));
            store.set({ ...entry, id, data: { ...entry.data, image } });
          }
        })
      );
    }
  };
}
