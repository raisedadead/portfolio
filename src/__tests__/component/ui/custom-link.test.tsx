import { CustomLink } from '@/components/custom-link';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

describe('CustomLink', () => {
  it.each(['https://example.com', '//example.com'])('protects a new external tab at %s and preserves rel', (href) => {
    render(
      <CustomLink href={href} target='_blank' rel='me'>
        External
      </CustomLink>
    );
    expect(screen.getByRole('link')).toHaveAttribute('rel', 'me noopener noreferrer');
  });

  it('preserves rel for links in the current tab', () => {
    render(
      <CustomLink href='/blog' rel='bookmark'>
        Blog
      </CustomLink>
    );
    expect(screen.getByRole('link')).toHaveAttribute('rel', 'bookmark');
  });
});
