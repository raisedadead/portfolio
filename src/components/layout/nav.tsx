import { Bars4Icon, BookOpenIcon, CpuChipIcon, UserIcon } from '@heroicons/react/24/outline';
import type React from 'react';

const links = [
  { href: '/blog', label: 'Blog', icon: BookOpenIcon },
  { href: '/uses', label: 'Uses', icon: CpuChipIcon },
  { href: '/story', label: 'Story', icon: UserIcon }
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

/** The badge on the chest of the hero. The icon of the browser tab shows it too. */
const Badge = () => (
  <svg viewBox='0 0 64 64' className='size-12' aria-hidden='true'>
    <path
      className='fill-brand-orange stroke-ink'
      strokeWidth='5'
      strokeLinejoin='round'
      d='M20 4h24l16 16v24L44 60H20L4 44V20z'
    />
    <path className='fill-none stroke-ink' strokeWidth='8' d='M20 48 31 16M34 48l11-32' />
  </svg>
);

export const Nav: React.FC<NavProps> = ({ className, showHomeButton = true, currentPath }) => {
  return (
    <div className={`relative flex h-12 items-stretch justify-between ${className ?? ''}`}>
      {showHomeButton && (
        <a
          href='/'
          className='comic-focus flex items-center rounded-full transition-[rotate] duration-150 hover:-rotate-12 motion-reduce:hover:rotate-0'
          aria-label='mrugesh.dev, home'
        >
          <Badge />
        </a>
      )}
      <nav aria-label='Site' className='ml-auto flex'>
        <ul aria-label='Sections' className='m-0 hidden list-none border-3 border-ink bg-ink p-0 md:flex'>
          {links.map((link) => (
            <li key={link.href} className='border-l-3 border-ink first:border-l-0'>
              <a
                href={link.href}
                aria-current={currentState(link.href, currentPath)}
                className='comic-focus-inset flex h-full items-center bg-paper px-5 font-display text-xl tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-brand-peach [&[aria-current]]:bg-ink [&[aria-current]]:text-brand-orange'
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        {/* The browser opens and closes this menu, so the page needs no script for it. */}
        <button
          type='button'
          popoverTarget={MENU_ID}
          className='comic-focus flex h-12 cursor-pointer items-center border-3 border-ink bg-paper px-3 transition-colors duration-100 hover:bg-brand-peach md:hidden'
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
              <a
                href={link.href}
                aria-current={currentState(link.href, currentPath)}
                className='comic-focus-inset flex w-full items-center py-2.5 pl-4 font-display text-xl tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-brand-peach [&[aria-current]]:bg-ink [&[aria-current]]:text-brand-orange'
              >
                <link.icon className='mr-2 h-6 w-6' aria-hidden='true' />
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};
