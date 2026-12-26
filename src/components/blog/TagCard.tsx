import React from 'react';

interface TagCardProps {
  name: string;
  slug: string;
  count: number;
}

const TagCard: React.FC<TagCardProps> = ({ name, slug, count }) => {
  return (
    <a
      href={`/blog/tags/${slug}`}
      className={
        'group comic-card-hover comic-focus block px-5 py-4 no-underline active:bg-ink active:text-white active:shadow-none'
      }
      aria-label={`View ${count} ${count === 1 ? 'post' : 'posts'} tagged with ${name}`}
    >
      <div className={'flex items-center justify-between'}>
        <h2 className={'text-2xl text-ink'}>{slug.toLowerCase()}</h2>
        <span
          className={'lettering rounded-full border-2 border-ink bg-hero-cyan px-3 py-0.5 text-sm text-ink'}
          aria-label={`${count} ${count === 1 ? 'post' : 'posts'}`}
        >
          {count}
        </span>
      </div>
      <p className={'mt-2 text-sm text-ink-soft'}>
        {count} {count === 1 ? 'post' : 'posts'}
      </p>
    </a>
  );
};

export default TagCard;
