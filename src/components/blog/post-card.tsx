import { CoverFallback, GuestCover } from '@/components/comic/cover-fallback';
import { formatDate } from '@/lib/formatDate';
import type { LightweightPost } from '@/types/blog';

type PostCardProps = {
  post: LightweightPost;
  heading: 'h2' | 'h3';
  /** On wide screens a splash shows the whole cover next to the summary. */
  isSplash?: boolean;
  /** The place in the list. It picks the ink colour behind the caption. */
  index?: number;
  isPriority?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const TONES = [
  '[--panel:var(--color-brand-peach)]',
  '[--panel:var(--color-brand-orange)]',
  '[--panel:var(--color-brand-teal)]',
  '[--panel:var(--color-brand-mint)]',
  '[--panel:var(--color-brand-orange)]',
  '[--panel:var(--color-brand-aqua)]'
];

const Cover = ({ post, isPriority }: { post: LightweightPost; isPriority: boolean }) => {
  const cover = post.data.coverImage;
  if (post.data.source === 'freecodecamp') {
    return <GuestCover />;
  }
  if (!cover?.url) {
    return <CoverFallback />;
  }
  return (
    <img
      src={cover.url}
      alt={cover.alt || post.data.title}
      width={cover.width}
      height={cover.height}
      loading={isPriority ? 'eager' : 'lazy'}
      fetchPriority={isPriority ? 'high' : undefined}
      decoding='async'
      className='cover-zoom absolute inset-0 h-full w-full object-cover'
    />
  );
};

const Details = ({ data, isExternal }: { data: LightweightPost['data']; isExternal: boolean }) => (
  <p className='lettering flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft group-hover:text-ink'>
    <span>{formatDate(new Date(data.publishedAt))}</span>
    {data.readingTime && (
      <>
        <span aria-hidden='true'>•</span>
        <span>{data.readingTime} min read</span>
      </>
    )}
    {isExternal && <span className='sr-only'>On freeCodeCamp, opens in a new tab</span>}
  </p>
);

export const PostCard: React.FC<PostCardProps> = ({
  post,
  heading: Heading,
  isSplash = false,
  index = 0,
  isPriority = false,
  className = '',
  style
}) => {
  const { data } = post;
  const isExternal = data.source === 'freecodecamp' && Boolean(data.externalUrl);
  const linkProps = isExternal
    ? { href: data.externalUrl, target: '_blank', rel: 'noopener noreferrer' }
    : { href: `/blog/${data.slug}`, 'data-astro-prefetch': 'hover' };
  const tone = TONES[index % TONES.length];

  /* The box of a panel overlaps its slanted neighbour, so only the visible link takes the pointer. */
  return (
    <article
      data-blog-post-id={post.id}
      data-post-slug={isExternal ? undefined : data.slug}
      style={style}
      className={`group pointer-events-none min-w-0 ${className}`.trim()}
    >
      {isSplash ? (
        <a {...linkProps} className='pointer-events-auto block h-full no-underline max-lg:slant'>
          <div className='flex flex-col max-lg:slant-art lg:flex-row lg:gap-(--gutter)'>
            <div className='border-ink max-lg:border-b-3 lg:slant lg:cut-end-back lg:w-[62%]'>
              <div className='relative aspect-video overflow-clip bg-caption lg:slant-art'>
                <Cover post={post} isPriority={isPriority} />
              </div>
            </div>
            <div className='lg:slant lg:cut-start-back lg:flex-1'>
              <div
                className={`halftone-rise flex h-full flex-col justify-center gap-4 bg-(--panel) p-4 max-sm:pb-10 sm:p-6 lg:slant-art lg:pr-8 lg:pl-20 ${tone}`}
              >
                <Heading className='text-display-sm text-ink group-hover:underline'>{data.title}</Heading>
                <div className='caption-box space-y-3 p-3 transition-colors duration-100 group-hover:bg-white sm:p-4'>
                  <p className='line-clamp-4 font-sans font-normal text-ink'>{data.brief}</p>
                  <Details data={data} isExternal={isExternal} />
                </div>
              </div>
            </div>
          </div>
        </a>
      ) : (
        <a {...linkProps} className='slant pointer-events-auto block h-full no-underline'>
          <div
            className={`slant-art halftone-rise relative flex min-h-84 flex-col justify-end overflow-clip lg:min-h-96 ${tone}`}
          >
            <div className='absolute inset-x-0 top-0 bottom-20 overflow-clip border-b-3 border-ink bg-caption'>
              <Cover post={post} isPriority={isPriority} />
            </div>
            <div className='caption-box slant-caption relative space-y-1.5 px-3.5 py-2.5 transition-colors duration-100 group-hover:bg-white'>
              <Heading className='text-xl text-ink'>{data.title}</Heading>
              <Details data={data} isExternal={isExternal} />
            </div>
          </div>
        </a>
      )}
    </article>
  );
};
