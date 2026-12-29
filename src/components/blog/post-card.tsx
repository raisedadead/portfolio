import { CoverFallback } from '@/components/comic/cover-fallback';
import { formatDate } from '@/lib/formatDate';
import type { CoverImage, GridPost } from '@/types/blog';

type PostCardProps = {
  post: GridPost;
  heading: 'h2' | 'h3';
  /** The place in the list. It picks the ink colour behind the caption. */
  index?: number;
  isPriority?: boolean;
  /** How wide the cover is on the page: `getCoverSizes`. */
  coverSizes: string;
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

const GUEST_ART: CoverImage = {
  url: '/images/story/guest.avif',
  srcSet: '/images/story/guest-900.avif 900w, /images/story/guest.avif 1280w',
  width: 1280,
  height: 720
};

const Cover = ({ post, isPriority, coverSizes }: Pick<PostCardProps, 'post' | 'isPriority' | 'coverSizes'>) => {
  const cover = post.data.coverImage;
  const isGuest = post.data.source === 'freecodecamp';
  if (!isGuest && !cover?.url) {
    return <CoverFallback />;
  }
  /* An article on freeCodeCamp keeps its own cover there, so the card shows a drawing of this site. */
  const art = isGuest ? GUEST_ART : cover;
  return (
    <img
      src={art?.url}
      srcSet={art?.srcSet}
      sizes={art?.srcSet && coverSizes}
      alt={isGuest ? '' : art?.alt || post.data.title}
      width={art?.width}
      height={art?.height}
      loading={isPriority ? 'eager' : 'lazy'}
      fetchPriority={isPriority ? 'high' : undefined}
      decoding='async'
      className='cover-zoom absolute inset-0 h-full w-full object-cover'
    />
  );
};

const Details = ({ data }: { data: GridPost['data'] }) => (
  <p className='lettering flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft group-hover:text-ink'>
    <span>{formatDate(new Date(data.publishedAt))}</span>
    {data.readingTime && (
      <>
        <span aria-hidden='true'>•</span>
        <span>{data.readingTime} min read</span>
      </>
    )}
  </p>
);

export const PostCard: React.FC<PostCardProps> = ({
  post,
  heading: Heading,
  index = 0,
  isPriority = false,
  coverSizes,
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
      <a {...linkProps} className='slant pointer-events-auto block h-full no-underline'>
        <div
          className={`slant-art halftone-rise relative flex min-h-84 flex-col justify-end overflow-clip lg:min-h-(--card-height,24rem) ${tone}`}
        >
          <div className='absolute inset-x-0 top-0 bottom-20 overflow-clip border-b-3 border-ink bg-caption'>
            <Cover post={post} isPriority={isPriority} coverSizes={coverSizes} />
          </div>
          <div className='caption-box slant-caption relative space-y-1.5 px-3.5 py-2.5 transition-colors duration-100 group-hover:bg-white'>
            {isExternal && (
              <>
                <p className='chip bg-brand-mint'>On freeCodeCamp</p>
                <span className='sr-only'>Opens in a new tab.</span>
              </>
            )}
            <Heading className='text-xl text-ink'>{data.title}</Heading>
            <Details data={data} />
          </div>
        </div>
      </a>
    </article>
  );
};
