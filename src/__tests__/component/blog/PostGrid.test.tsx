import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';
import type { LightweightPost } from '@/types/blog';
import PostGrid from '@/components/blog/PostGrid';

vi.mock('@sentry/astro', () => ({ metrics: { count: vi.fn() } }));

const posts: Array<LightweightPost> = Array.from({ length: 10 }, (_, i) => ({
  id: `post-${i}`,
  data: {
    slug: `post-${i}`,
    title: `Post ${i}`,
    brief: `Brief ${i}`,
    coverImage: { url: `/_emdash/api/media/file/cover-${i}.webp`, alt: `Cover ${i}`, width: 1280, height: 720 },
    tags: [],
    publishedAt: new Date('2025-01-01'),
    readingTime: 5,
    source: 'local'
  }
}));

const sizesOf = (name: string) => screen.getByAltText(name).getAttribute('sizes');

describe('PostGrid', () => {
  it('reveals the next batch immediately and stops at the end', () => {
    render(<PostGrid posts={posts} />);
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(screen.getByText('Showing 6 of 10')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More! 4 more posts' }));
    expect(screen.getAllByRole('article')).toHaveLength(10);
    expect(screen.queryByRole('button', { name: /^More!/ })).not.toBeInTheDocument();
    expect(screen.getByText("That's all 10 posts.")).toBeInTheDocument();
  });

  it('honors custom batch sizes', () => {
    render(<PostGrid posts={posts} initialCount={2} postsPerLoad={4} />);
    expect(screen.getAllByRole('article')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'More! 4 more posts' }));
    expect(screen.getAllByRole('article')).toHaveLength(6);
  });

  it('filters by a shared tag in place and clears on a second press', () => {
    const zsh = { name: 'Zsh', slug: 'zsh' };
    const tagged = posts.map((post, i) => ({ ...post, data: { ...post.data, tags: i < 3 ? [zsh] : [] } }));
    render(<PostGrid posts={tagged} />);
    const chip = screen.getByRole('button', { name: /#zsh/ });
    fireEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('status')).toHaveTextContent('3 posts tagged #zsh');
    fireEvent.click(chip);
    expect(screen.getAllByRole('article')).toHaveLength(6);
  });

  it('asks for a wider cover when one post fills the row', () => {
    const srcSet = '/small.webp 720w, /large.webp 1280w';
    const [first, second, third] = posts.map((post) => ({
      ...post,
      data: { ...post.data, coverImage: { ...post.data.coverImage, url: '/large.webp', srcSet } }
    }));
    const { rerender } = render(<PostGrid posts={[first]} />);
    expect(screen.getByAltText('Cover 0')).toHaveAttribute('srcset', srcSet);
    expect(sizesOf('Cover 0')).toMatch(/^\(min-width: 64rem\) min\(78rem, 93vw\)/);
    rerender(<PostGrid posts={[first, second, third]} />);
    expect(sizesOf('Cover 0')).toMatch(/^\(min-width: 64rem\) 34rem, \(min-width: 40rem\) 34rem/);
    expect(sizesOf('Cover 2')).toMatch(/^\(min-width: 64rem\) 34rem, \(min-width: 40rem\) min\(78rem, 93vw\)/);
  });

  it('renders cover metadata and the local article destination', () => {
    render(<PostGrid posts={[posts[0]]} />);
    const image = screen.getByAltText('Cover 0');
    expect(image).toHaveAttribute('src', posts[0].data.coverImage?.url);
    expect(image).toHaveAttribute('width', '1280');
    expect(image).toHaveAttribute('height', '720');
    expect(screen.getByRole('link')).toHaveAttribute('href', '/blog/post-0');
    expect(screen.getByText('Jan 01, 2025')).toBeInTheDocument();
    expect(screen.getByText('5 min read')).toBeInTheDocument();
  });

  it('tells that an article is on freeCodeCamp, and does not load its cover from there', () => {
    const external: LightweightPost = {
      ...posts[0],
      data: {
        ...posts[0].data,
        source: 'freecodecamp',
        externalUrl: 'https://www.freecodecamp.org/news/article/',
        coverImage: { url: 'https://cdn.freecodecamp.org/cover.webp' }
      }
    };
    render(<PostGrid posts={[external]} />);
    const link = screen.getByRole('link', { name: /On freeCodeCamp.*Opens in a new tab/ });
    expect(link).toHaveAttribute('href', external.data.externalUrl);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('loads only the first cover early', () => {
    render(<PostGrid posts={posts} />);
    const covers = screen.getAllByRole('img');
    expect(covers.map((cover) => cover.getAttribute('loading'))).toEqual(['eager', ...Array(5).fill('lazy')]);
  });

  it('renders posts without covers and handles an empty list', () => {
    const { rerender } = render(
      <PostGrid posts={[{ ...posts[0], data: { ...posts[0].data, coverImage: undefined } }]} />
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', '/blog/post-0');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    rerender(<PostGrid posts={[]} />);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
