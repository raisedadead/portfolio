type LinkCardProps = Omit<React.ComponentPropsWithoutRef<'a'>, 'title'> & {
  href: string;
  title: string;
  text?: React.ReactNode;
  meta?: React.ReactNode;
};

export const LinkCard: React.FC<LinkCardProps> = ({ title, text, meta, className = '', ...props }) => (
  <a {...props} className={`comic-card comic-focus group block h-full px-4 py-3 no-underline ${className}`.trim()}>
    {meta && <span className='lettering mb-1 block text-sm text-ink-soft group-hover:text-ink'>{meta}</span>}
    <span className='block font-display text-xl tracking-wide text-ink'>{title}</span>
    {text && <span className='block text-sm text-ink-soft group-hover:text-ink'>{text}</span>}
  </a>
);
