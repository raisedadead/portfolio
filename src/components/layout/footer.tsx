type FooterProps = {
  currentYear: number;
  className?: string;
};
export const Footer: React.FC<FooterProps> = ({ currentYear, className }) => {
  const anchorClass =
    'inline-block px-2 py-1 text-white no-underline transition-colors duration-100 hover:bg-brand-peach hover:text-ink comic-focus-inset';
  return (
    <footer className={className}>
      <div className='lettering bg-ink py-4 pr-28 pl-4 text-sm text-white sm:pl-28 sm:text-center'>
        <p>
          © 2012-<span data-current-year>{currentYear}</span> Mrugesh Mohapatra Co. — All rights reserved.
        </p>
        <p className='mt-2 max-sm:-ml-2'>
          <a href='/terms' className={anchorClass}>
            Terms
          </a>
          <span className='max-sm:hidden'>•</span>
          <a href='/privacy' className={anchorClass}>
            Privacy
          </a>
          <span className='max-sm:hidden'>•</span>
          <a href='/refunds' className={anchorClass}>
            Refunds
          </a>
          <span className='max-sm:hidden'>•</span>
          <a href='/about' className={anchorClass}>
            About
          </a>
          <span className='max-sm:hidden'>•</span>
          <a href='/contact' className={anchorClass}>
            Contact
          </a>
        </p>
      </div>
    </footer>
  );
};
