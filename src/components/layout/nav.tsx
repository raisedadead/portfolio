import { Bars4Icon, BookOpenIcon, CpuChipIcon, UserIcon } from '@heroicons/react/24/outline';
import type React from 'react';
import { CustomLink as Link } from '@/components/custom-link';

const links = [
  { href: '/blog', label: 'Blog', icon: BookOpenIcon },
  { href: '/uses', label: 'Uses', icon: CpuChipIcon },
  { href: '/about', label: 'About', icon: UserIcon }
];

const currentState = (href: string, path?: string): 'page' | 'true' | undefined => {
  if (!path) {
    return undefined;
  }
  if (path === href || path === `${href}/`) {
    return 'page';
  }
  return path.startsWith(`${href}/`) ? 'true' : undefined;
};

type NavProps = {
  className?: string;
  showHomeButton?: boolean;
  currentPath?: string;
};

const MENU_ID = 'site-menu';

export const Nav: React.FC<NavProps> = ({ className, showHomeButton = true, currentPath }) => {
  return (
    <nav aria-label='Site' className={`relative flex h-12 items-stretch justify-between ${className ?? ''}`}>
      {showHomeButton && (
        <Link
          href='/'
          className='comic-focus flex items-center border-3 border-ink bg-brand-orange px-3 font-display text-[min(1.5rem,9vw)] tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-brand-mint'
          aria-label='mrugesh.dev, home'
        >
          mrugesh.dev
        </Link>
      )}
      <ul aria-label='Sections' className='m-0 ml-auto hidden list-none border-3 border-ink bg-paper p-0 md:flex'>
        {links.map((link) => (
          <li key={link.href} className='border-l-3 border-ink first:border-l-0'>
            <Link
              href={link.href}
              aria-current={currentState(link.href, currentPath)}
              className='comic-focus-inset flex h-full items-center px-5 font-display text-xl tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-brand-peach [&[aria-current]]:bg-ink [&[aria-current]]:text-brand-orange'
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      {/* The browser opens and closes this menu, so the page needs no script for it. */}
      <button
        type='button'
        popoverTarget={MENU_ID}
        className='comic-focus ml-auto flex h-12 cursor-pointer items-center border-3 border-ink bg-brand-peach px-3 md:hidden'
      >
        <span className='sr-only'>Open navigation menu</span>
        <Bars4Icon className='h-6 w-6' aria-hidden='true' />
      </button>
      <ul
        id={MENU_ID}
        popover='auto'
        aria-label='Menu'
        className='site-menu m-0 w-48 list-none border-3 border-ink bg-paper p-0 md:hidden'
      >
        {links.map((link) => (
          <li key={link.href} className='border-b-3 border-ink last:border-b-0'>
            <Link
              href={link.href}
              aria-current={currentState(link.href, currentPath)}
              className='comic-focus-inset flex w-full items-center py-2.5 pl-4 font-display text-xl tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-brand-peach [&[aria-current]]:bg-ink [&[aria-current]]:text-brand-orange'
            >
              <link.icon className='mr-2 h-6 w-6' aria-hidden='true' />
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};
