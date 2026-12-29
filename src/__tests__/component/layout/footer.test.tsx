import { Footer } from '@/components/layout/footer';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vite-plus/test';

it('links to the legal pages and to the contact details', () => {
  render(<Footer currentYear={2030} />);
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
    '/terms',
    '/privacy',
    '/refunds',
    '/about',
    '/contact'
  ]);
});
