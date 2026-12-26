import { LinkCard } from '@/components/comic/link-card';

type TagCardProps = {
  name: string;
  slug: string;
  count: number;
};

const TagCard: React.FC<TagCardProps> = ({ name, slug, count }) => {
  const posts = `${count} ${count === 1 ? 'post' : 'posts'}`;
  return (
    <LinkCard
      href={`/blog/tags/${slug}`}
      title={slug.toLowerCase()}
      text={posts}
      aria-label={`View ${posts} tagged with ${name}`}
    />
  );
};

export default TagCard;
