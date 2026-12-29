type PageLinkProps = Omit<React.ComponentPropsWithoutRef<'a'>, 'children'> & {
  href: string;
  label: string;
  /** Small words on a tag that sits on the top edge. */
  tag?: string;
  size?: 'md' | 'lg';
};

/** The quiet sister of the booking button. It takes the visitor to another page. */
export const PageLink: React.FC<PageLinkProps> = ({ label, tag, size = 'lg', className = '', ...props }) => (
  <a {...props} className={`comic-button comic-button-${size} page-link ${className}`.trim()}>
    {tag && <small>{tag} </small>}
    {label}
  </a>
);
