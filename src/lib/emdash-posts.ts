import { curlQuotes } from '@/lib/quotes';
import type { LightweightPost, Tag } from '@/types/blog';
import { coverSrcset } from './cover-srcset';

export interface EmdashMediaValue {
  id?: string;
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  meta?: { storageKey?: string };
}

export interface EmdashTerm {
  slug: string;
  label: string;
}

export interface EmdashPortableSpan {
  _type: string;
  text?: string;
}

export interface EmdashPortableBlock {
  _type: string;
  style?: string;
  children?: Array<EmdashPortableSpan>;
  code?: string;
}

export interface EmdashPostData {
  title: string;
  date: string;
  modified?: string;
  cover?: EmdashMediaValue;
  brief?: string;
  reading_time?: string;
  content?: Array<EmdashPortableBlock>;
  seo_title?: string;
  seo_description?: string;
  terms?: Record<string, Array<EmdashTerm>>;
}

export interface EmdashPostEntry {
  id: string;
  data: EmdashPostData;
}

export const MEDIA_FILE_ROUTE = '/_emdash/api/media/file';

export const SAFE_STORAGE_KEY = /^[A-Za-z0-9._-]+$/;

export function mediaValueToUrl(value: EmdashMediaValue | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  if (value.src) {
    return value.src;
  }
  const key = value.meta?.storageKey || value.id;
  return key && SAFE_STORAGE_KEY.test(key) ? `${MEDIA_FILE_ROUTE}/${key}` : undefined;
}

export function termsToTags(terms: Record<string, Array<EmdashTerm>> | undefined): Array<Tag> {
  return (terms?.tag ?? []).map((term) => ({ name: term.label, slug: term.slug }));
}

export function portableTextWordCount(blocks: Array<EmdashPortableBlock> | undefined): number {
  let count = 0;
  for (const block of blocks ?? []) {
    const text =
      block._type === 'code' ? (block.code ?? '') : (block.children ?? []).map((span) => span.text ?? '').join(' ');
    count += text.split(/\s+/).filter(Boolean).length;
  }
  return count;
}

const BRIEF_MAX = 160;

export function extractBrief(brief: string | undefined, blocks: Array<EmdashPortableBlock> | undefined): string {
  if (brief) {
    return brief;
  }
  const firstText = (blocks ?? []).find((block) => block._type === 'block' && (block.style ?? 'normal') === 'normal');
  const text = (firstText?.children ?? [])
    .map((span) => span.text ?? '')
    .join('')
    .trim();
  if (text.length <= BRIEF_MAX) {
    return text;
  }
  const cut = text.slice(0, BRIEF_MAX - 1);
  const lastSpace = /\s/.test(text[BRIEF_MAX - 1]) ? cut.length : cut.lastIndexOf(' ');
  const words = lastSpace > 0 ? cut.slice(0, lastSpace).replace(/[\s,;:]+$/, '') : cut;
  return `${words}…`;
}

export function readingTimeMinutes(data: EmdashPostData): number {
  const explicit = Number.parseInt(data.reading_time ?? '', 10);
  if (Number.isFinite(explicit) && explicit > 0) {
    return explicit;
  }
  return Math.max(1, Math.ceil(portableTextWordCount(data.content) / 200));
}

export function normalizeEmdashPosts(entries: Array<EmdashPostEntry>, hostname: string): Array<LightweightPost> {
  return entries.map((entry) => {
    const { data } = entry;
    const coverUrl = mediaValueToUrl(data.cover);
    return {
      id: entry.id,
      data: {
        slug: entry.id,
        title: curlQuotes(data.title),
        brief: curlQuotes(extractBrief(data.brief, data.content)),
        coverImage: coverUrl
          ? {
              url: coverUrl,
              srcSet: coverSrcset(coverUrl, data.cover?.width, hostname),
              alt: data.cover?.alt,
              width: data.cover?.width,
              height: data.cover?.height
            }
          : undefined,
        tags: termsToTags(data.terms),
        publishedAt: new Date(data.date),
        readingTime: readingTimeMinutes(data),
        source: 'local' as const
      }
    };
  });
}
