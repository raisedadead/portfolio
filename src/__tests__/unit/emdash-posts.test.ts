import { describe, expect, it } from 'vite-plus/test';
import {
  extractBrief,
  MEDIA_FILE_ROUTE,
  mediaValueToUrl,
  normalizeEmdashPosts,
  portableTextWordCount,
  readingTimeMinutes,
  termsToTags
} from '@/lib/emdash-posts';
import type { EmdashPortableBlock, EmdashPostEntry } from '@/lib/emdash-posts';

const BLOCKS: Array<EmdashPortableBlock> = [
  { _type: 'block', style: 'h2', children: [{ _type: 'span', text: 'Heading words here' }] },
  { _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'First paragraph of the post body.' }] },
  { _type: 'code', code: 'echo one two' }
];

describe('mediaValueToUrl', () => {
  it('builds the media route from a safe storage key', () => {
    expect(mediaValueToUrl({ id: 'ULID', meta: { storageKey: 'ULID.webp' } })).toBe(`${MEDIA_FILE_ROUTE}/ULID.webp`);
  });

  it('prefers an explicit src and falls back to the bare id', () => {
    expect(mediaValueToUrl({ id: 'X', src: 'https://cdn.example.com/a.png' })).toBe('https://cdn.example.com/a.png');
    expect(mediaValueToUrl({ id: 'BAREULID' })).toBe(`${MEDIA_FILE_ROUTE}/BAREULID`);
  });

  it('rejects keys outside the safe charset instead of building a traversal URL', () => {
    expect(mediaValueToUrl({ id: 'a', meta: { storageKey: '../secrets' } })).toBeUndefined();
    expect(mediaValueToUrl({ id: 'a', meta: { storageKey: 'x?y#z' } })).toBeUndefined();
    expect(mediaValueToUrl(undefined)).toBeUndefined();
  });
});

describe('termsToTags', () => {
  it('maps tag terms to the UI Tag shape', () => {
    expect(termsToTags({ tag: [{ slug: 'github-actions', label: 'Github Actions' }] })).toEqual([
      { name: 'Github Actions', slug: 'github-actions' }
    ]);
  });

  it('returns empty for missing taxonomies', () => {
    expect(termsToTags(undefined)).toEqual([]);
    expect(termsToTags({})).toEqual([]);
  });
});

describe('portableTextWordCount', () => {
  it('counts words across text and code blocks', () => {
    expect(portableTextWordCount(BLOCKS)).toBe(3 + 6 + 3);
  });

  it('handles empty input', () => {
    expect(portableTextWordCount(undefined)).toBe(0);
    expect(portableTextWordCount([])).toBe(0);
  });
});

describe('extractBrief', () => {
  it('prefers an explicit brief', () => {
    expect(extractBrief('given brief', BLOCKS)).toBe('given brief');
  });

  it('falls back to the first normal paragraph', () => {
    expect(extractBrief(undefined, BLOCKS)).toBe('First paragraph of the post body.');
  });

  it('cuts a long paragraph at a word boundary within 160 chars', () => {
    const text = 'Docker builds can become cumbersome, especially when dealing with large codebases. '.repeat(4);
    const brief = extractBrief(undefined, [{ _type: 'block', style: 'normal', children: [{ _type: 'span', text }] }]);
    expect(brief.length).toBeLessThanOrEqual(160);
    expect(brief.endsWith('…')).toBe(true);
    expect(text.startsWith(brief.slice(0, -1))).toBe(true);
    expect(text[brief.length - 1]).toBe(' ');
  });

  it('keeps the last word when it ends exactly at the cut', () => {
    const text = `${'a'.repeat(150)} ${'b'.repeat(8)} tail words`;
    const brief = extractBrief(undefined, [{ _type: 'block', style: 'normal', children: [{ _type: 'span', text }] }]);
    expect(brief).toBe(`${'a'.repeat(150)} ${'b'.repeat(8)}…`);
  });

  it('hard-cuts a long paragraph without spaces', () => {
    const brief = extractBrief(undefined, [
      { _type: 'block', style: 'normal', children: [{ _type: 'span', text: 'x'.repeat(300) }] }
    ]);
    expect(brief).toBe(`${'x'.repeat(159)}…`);
  });
});

describe('readingTimeMinutes', () => {
  it('uses an explicit numeric reading_time', () => {
    expect(readingTimeMinutes({ title: 't', date: '2023-01-01', reading_time: '7' })).toBe(7);
  });

  it('estimates from content at 200 wpm with a floor of 1', () => {
    expect(readingTimeMinutes({ title: 't', date: '2023-01-01', content: BLOCKS })).toBe(1);
  });
});

describe('normalizeEmdashPosts', () => {
  it('maps an entry to the LightweightPost shape', () => {
    const entry: EmdashPostEntry = {
      id: 'my-post',
      data: {
        title: 'My Post',
        date: '2023-05-07T00:00:00.000Z',
        cover: { id: 'C', alt: 'cover alt', width: 1280, height: 720, meta: { storageKey: 'C.webp' } },
        content: BLOCKS,
        terms: { tag: [{ slug: 'dns', label: 'Dns' }] }
      }
    };
    expect(normalizeEmdashPosts([entry], 'localhost')).toEqual([
      {
        id: 'my-post',
        data: {
          slug: 'my-post',
          title: 'My Post',
          brief: 'First paragraph of the post body.',
          coverImage: { url: `${MEDIA_FILE_ROUTE}/C.webp`, alt: 'cover alt', width: 1280, height: 720 },
          tags: [{ name: 'Dns', slug: 'dns' }],
          publishedAt: new Date('2023-05-07T00:00:00.000Z'),
          readingTime: 1,
          source: 'local'
        }
      }
    ]);
  });

  it('gives a cover smaller sizes on the live site', () => {
    const cover = { id: 'C', width: 1280, height: 720, meta: { storageKey: 'C.webp' } };
    const [post] = normalizeEmdashPosts([{ id: 'p', data: { title: 'P', date: '2023-01-01', cover } }], 'mrugesh.dev');
    expect(post.data.coverImage?.srcSet).toContain(`${MEDIA_FILE_ROUTE}/C.webp 720w`);
  });

  it('omits coverImage when the media value is unusable', () => {
    const entry: EmdashPostEntry = {
      id: 'p',
      data: { title: 'P', date: '2023-01-01', cover: { id: 'bad key!' } }
    };
    expect(normalizeEmdashPosts([entry], 'localhost')[0].data.coverImage).toBeUndefined();
  });
});
