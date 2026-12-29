import { Social } from '@/components/social';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vite-plus/test';

it('links to each profile and claims it as mine', () => {
  render(<Social />);
  const links = screen.getAllByRole('link');
  expect(new Set(links.map((link) => link.getAttribute('href')))).toEqual(
    new Set([
      'https://github.com/raisedadead',
      'https://instagram.com/raisedadead',
      'https://linkedin.com/in/mrugeshm',
      'https://peerlist.io/mrugesh',
      'https://twitter.com/raisedadead'
    ])
  );
  expect(links.every((link) => link.getAttribute('rel') === 'me')).toBe(true);
});
