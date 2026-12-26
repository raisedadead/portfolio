import { Menu, MenuButton, MenuItem, MenuItems, Transition } from '@headlessui/react';
import { Bars4Icon, BookOpenIcon, CpuChipIcon, UserIcon } from '@heroicons/react/24/outline';
import type React from 'react';
import { Fragment, useEffect, useState } from 'react';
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

export const Nav: React.FC<NavProps> = ({ className, showHomeButton = true, currentPath }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
    } else {
      document.body.style.paddingRight = '0';
    }
  }, [isMenuOpen]);

  return (
    <nav aria-label='Site' className={`relative flex h-12 items-stretch justify-between ${className ?? ''}`}>
      {showHomeButton && (
        <Link
          href='/'
          className='comic-focus flex items-center border-3 border-ink bg-hero-red px-3 font-display text-2xl tracking-wide text-white no-underline transition-colors duration-100 hover:bg-ink'
          aria-label='Go Home'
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
              className='comic-focus-inset flex h-full items-center px-5 font-display text-xl tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-hero-yellow [&[aria-current]]:bg-ink [&[aria-current]]:text-hero-yellow'
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      <Menu as='div' className='relative ml-auto text-left md:hidden'>
        {({ open }) => (
          <>
            <div>
              <MenuButton
                className='flex h-12 cursor-pointer items-center border-3 border-ink bg-hero-yellow px-3 comic-focus'
                onClick={() => setIsMenuOpen(open)}
              >
                <span className='sr-only'>Open navigation menu</span>
                <Bars4Icon className='h-6 w-6' aria-hidden='true' />
              </MenuButton>
            </div>

            <Transition
              as={Fragment}
              enter='transition ease-out duration-100'
              enterFrom='transform opacity-0 scale-95'
              enterTo='transform opacity-100 scale-100'
              leave='transition ease-in duration-75'
              leaveFrom='transform opacity-100 scale-100'
              leaveTo='transform opacity-0 scale-95'
            >
              <MenuItems className='absolute right-0 z-10 mt-2 w-48 border-3 border-ink bg-paper focus-visible:outline-none'>
                {links.map((link) => (
                  <MenuItem key={link.href}>
                    <Link
                      href={link.href}
                      className='inline-flex h-full w-full items-center justify-start border-b-3 border-ink py-2.5 pl-4 font-display text-xl tracking-wide text-ink no-underline transition-colors duration-100 hover:bg-hero-yellow active:bg-ink active:text-white data-focus:bg-hero-yellow'
                      aria-label={link.label}
                    >
                      <link.icon className='mr-2 flex h-6 w-6' aria-hidden='true' />
                      {link.label}
                    </Link>
                  </MenuItem>
                ))}
              </MenuItems>
            </Transition>
          </>
        )}
      </Menu>
    </nav>
  );
};
