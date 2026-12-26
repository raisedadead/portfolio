import { Nav } from '@/components/layout/nav';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

describe('Nav', () => {
  it('connects the menu button to a menu with every section', () => {
    render(<Nav currentPath='/uses' />);
    const trigger = screen.getByRole('button', { name: 'Open navigation menu' });
    const menu = screen.getByRole('list', { name: 'Menu' });
    expect(trigger).toHaveAttribute('popovertarget', menu.id);
    expect(menu).toHaveAttribute('popover');
    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(['/blog', '/uses', '/about']);
    expect(within(menu).getByRole('link', { name: 'Uses' })).toHaveAttribute('aria-current', 'page');
  });

  it('can omit the home link', () => {
    const { rerender } = render(<Nav />);
    expect(screen.getByRole('link', { name: /^mrugesh\.dev/ })).toHaveAttribute('href', '/');
    rerender(<Nav showHomeButton={false} />);
    expect(screen.queryByRole('link', { name: /^mrugesh\.dev/ })).not.toBeInTheDocument();
  });

  it('marks the current section in the inline links', () => {
    const { rerender } = render(<Nav currentPath='/blog' />);
    const inline = screen.getByRole('list', { name: 'Sections' });
    expect(within(inline).getByRole('link', { name: 'Blog' })).toHaveAttribute('aria-current', 'page');
    rerender(<Nav currentPath='/blog/some-post' />);
    expect(within(inline).getByRole('link', { name: 'Blog' })).toHaveAttribute('aria-current', 'true');
    expect(within(inline).getByRole('link', { name: 'Uses' })).not.toHaveAttribute('aria-current');
  });
});
