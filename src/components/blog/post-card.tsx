import { CoverFallback } from '@/components/comic/cover-fallback';
import { formatDate } from '@/lib/formatDate';
import type { LightweightPost } from '@/types/blog';

type PostCardProps = {
  post: LightweightPost;
  heading: 'h2' | 'h3';
  /** `splash` puts the cover beside the text on wide screens, `lead` is a tall card, `compact` has no summary. */
  size?: 'splash' | 'lead' | 'standard' | 'compact';
  isPriority?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const COVER_SHAPE = {
  splash: 'lg:w-3/5 lg:border-r-3 lg:border-b-0',
  lead: 'lg:aspect-auto lg:min-h-72 lg:grow',
  standard: '',
  compact: ''
};

const BODY_SHAPE = {
  splash: 'grow lg:justify-center',
  lead: '',
  standard: 'grow',
  compact: 'grow'
};

export const PostCard: React.FC<PostCardProps> = ({
  post,
  heading: Heading,
  size = 'standard',
  isPriority = false,
  className = '',
  style
}) => {
  const { data } = post;
  const isExternal = data.source === 'freecodecamp' && Boolean(data.externalUrl);
  const linkProps = isExternal
    ? { href: data.externalUrl, target: '_blank', rel: 'noopener noreferrer' }
    : { href: `/blog/${data.slug}`, 'data-astro-prefetch': 'hover' };
  const isLarge = size === 'splash' || size === 'lead';

  return (
    <article
      data-blog-post-id={post.id}
      data-post-slug={isExternal ? undefined : data.slug}
      style={style}
      className={`panel group h-full overflow-hidden [--panel:white] ${className}`.trim()}
    >
      <a
        {...linkProps}
        className={`comic-focus-inset flex h-full flex-col no-underline transition-colors duration-100 hover:bg-brand-peach ${size === 'splash' ? 'lg:flex-row' : ''}`}
      >
        <div
          className={`relative aspect-video w-full shrink-0 overflow-hidden border-b-3 border-ink bg-caption ${COVER_SHAPE[size]}`}
          data-post-cover
        >
          {data.coverImage?.url ? (
            <img
              src={data.coverImage.url}
              alt={data.coverImage.alt || data.title}
              width={data.coverImage.width}
              height={data.coverImage.height}
              loading={isPriority ? 'eager' : 'lazy'}
              fetchPriority={isPriority ? 'high' : undefined}
              decoding='async'
              className='cover-zoom absolute inset-0 h-full w-full object-cover'
            />
          ) : (
            <CoverFallback />
          )}
        </div>
        <div className={`flex flex-col gap-2 p-4 ${isLarge ? 'sm:p-6' : ''} ${BODY_SHAPE[size]}`}>
          <Heading className={`text-ink ${isLarge ? 'text-display-sm' : 'text-xl'}`}>{data.title}</Heading>
          {size !== 'compact' && (
            <p className={`text-ink-soft group-hover:text-ink ${isLarge ? 'line-clamp-4' : 'line-clamp-3 text-sm'}`}>
              {data.brief}
            </p>
          )}
          <p
            className={`lettering flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft group-hover:text-ink ${size === 'splash' ? 'mt-auto lg:mt-2' : 'mt-auto'}`}
          >
            <span>{formatDate(new Date(data.publishedAt))}</span>
            {data.readingTime && (
              <>
                <span aria-hidden='true'>•</span>
                <span>{data.readingTime} min read</span>
              </>
            )}
            {isExternal && (
              <span className='chip bg-brand-mint'>
                freeCodeCamp<span className='sr-only'>, opens in a new tab</span>
              </span>
            )}
          </p>
        </div>
      </a>
    </article>
  );
};
