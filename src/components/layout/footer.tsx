import { CustomLink as Link } from '@/components/custom-link';

type FooterProps = {
  currentYear: number;
  isDefault?: boolean;
  className?: string;
};
export const Footer: React.FC<FooterProps> = (props: FooterProps) => {
  const { currentYear, isDefault = false, className } = props;
  const footerType = isDefault
    ? 'lettering bg-ink px-4 py-4 text-center text-sm text-white'
    : 'lettering bg-ink px-4 py-4 text-center text-white';
  const anchorClass =
    'inline-block px-2 py-1 text-white no-underline transition-colors duration-100 hover:bg-brand-peach hover:text-ink comic-focus-inset';
  return (
    <footer className={className}>
      <div className={footerType}>
        <p>© 2012-{currentYear} Mrugesh Mohapatra Co. — All rights reserved.</p>
        <p className='mt-2'>
          {!isDefault && (
            <>
              <Link href='/' aria-label='Home' className={anchorClass}>
                Home
              </Link>
              •
            </>
          )}
          <Link href='/terms' aria-label='Terms & Conditions' className={anchorClass}>
            Terms
          </Link>
          •
          <Link href='/privacy' aria-label='Privacy Policy' className={anchorClass}>
            Privacy
          </Link>
          •
          <Link href='/refunds' aria-label='Refunds & Cancellation Policy' className={anchorClass}>
            Refunds
          </Link>
          •
          <Link href='/about' aria-label='Contact Us' className={anchorClass}>
            About & Contact
          </Link>
        </p>
      </div>
    </footer>
  );
};
