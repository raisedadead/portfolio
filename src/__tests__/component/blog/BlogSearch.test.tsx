import BlogSearch from '@/components/blog/BlogSearch';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { LightweightPost } from '@/types/blog';

vi.mock('@sentry/astro', () => ({ metrics: { count: vi.fn(), distribution: vi.fn() } }));

const post = (slug: string, title: string, brief: string, ...tags: Array<string>): LightweightPost => ({
  id: slug,
  data: {
    slug,
    title,
    brief,
    tags: tags.map((name) => ({ name, slug: name.toLowerCase() })),
    publishedAt: new Date('2025-01-15'),
    readingTime: 5,
    source: 'local'
  }
});

const posts = [
  post('post-1', 'Getting Started with TypeScript', 'Learn the basics', 'Tutorial'),
  post('post-2', 'Advanced React', 'Explore patterns for large apps', 'React'),
  post('post-3', 'CSS Grid Layout Guide', 'Modern web layouts', 'Tutorial')
];

const search = (query: string) => {
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: query } });
  return input;
};
const results = () => screen.queryAllByRole('option').map((option) => option.getAttribute('href'));

describe('BlogSearch', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it.each([
    ['title', 'TypeScript', ['/blog/post-1']],
    ['excerpt', 'patterns', ['/blog/post-2']],
    ['tag', 'Tutorial', ['/blog/post-1', '/blog/post-3']],
    ['title in capitals', 'REACT', ['/blog/post-2']]
  ])('finds posts by %s', (_part, query, found) => {
    render(<BlogSearch posts={posts} />);
    search(query);
    expect(results()).toEqual(found);
  });

  it('shows eight results at most', () => {
    render(<BlogSearch posts={Array.from({ length: 20 }, (_, i) => post(`post-${i}`, `Post ${i}`, ''))} />);
    search('Post');
    expect(results()).toHaveLength(8);
  });

  it('says when nothing matches', () => {
    render(<BlogSearch posts={posts} />);
    search('nonexistent');
    expect(screen.getByRole('status')).toHaveTextContent('No posts match your search');
  });

  it('closes when the visitor clears the words', () => {
    render(<BlogSearch posts={posts} />);
    search('React');
    search('');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('points aria-controls at the list only while it shows', () => {
    render(<BlogSearch posts={posts} />);
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-controls');
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    const input = search('TypeScript');
    expect(input).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('moves through the results with the arrow keys and tells a screen reader', () => {
    render(<BlogSearch posts={posts} />);
    const input = search('Tutorial');
    const [first, second] = screen.getAllByRole('option');
    for (const [key, option] of [
      ['ArrowDown', first],
      ['ArrowDown', second],
      ['ArrowUp', first]
    ] as const) {
      fireEvent.keyDown(input, { key });
      expect(option).toHaveAttribute('aria-selected', 'true');
      expect(input).toHaveAttribute('aria-activedescendant', option.id);
      expect(vi.mocked(option.scrollIntoView).mock.contexts.at(-1)).toBe(option);
    }
  });

  it('opens the chosen post with Enter', () => {
    render(<BlogSearch posts={posts} />);
    const input = search('TypeScript');
    const click = vi.spyOn(screen.getByRole('option'), 'click').mockImplementation(() => {});
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(click).toHaveBeenCalledOnce();
  });

  it('opens an article on freeCodeCamp with Enter and closes the list', () => {
    const [first] = posts;
    const url = 'https://www.freecodecamp.org/news/typescript/';
    render(<BlogSearch posts={[{ ...first, data: { ...first.data, source: 'freecodecamp', externalUrl: url } }]} />);
    const input = search('TypeScript');
    const option = screen.getByRole('option');
    expect(option).toHaveAttribute('href', url);
    const click = vi.spyOn(option, 'click');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(click).toHaveBeenCalledOnce();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes on Escape', () => {
    render(<BlogSearch posts={posts} />);
    fireEvent.keyDown(search('TypeScript'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes on a press outside, and opens again when the visitor comes back', () => {
    render(<BlogSearch posts={posts} />);
    const input = search('TypeScript');
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.focus(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('closes when the focus moves on, but not when it moves to a result', () => {
    render(
      <>
        <BlogSearch posts={posts} />
        <button type='button'>Next</button>
      </>
    );
    const input = search('TypeScript');
    fireEvent.blur(input, { relatedTarget: screen.getByRole('option') });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.blur(input, { relatedTarget: screen.getByRole('button') });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('stays open on a press in the search box or on a result', () => {
    render(<BlogSearch posts={posts} />);
    fireEvent.mouseDown(search('TypeScript'));
    fireEvent.mouseDown(screen.getByRole('option'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('chooses the result under a moving pointer, but not under one that rests', () => {
    render(<BlogSearch posts={posts} />);
    search('Tutorial');
    const [, second] = screen.getAllByRole('option');
    const move = (movementY: number) => {
      const event = createEvent.mouseMove(second);
      Object.defineProperty(event, 'movementX', { value: 0 });
      Object.defineProperty(event, 'movementY', { value: movementY });
      fireEvent(second, event);
    };
    move(0);
    expect(second).toHaveAttribute('aria-selected', 'false');
    move(3);
    expect(second).toHaveAttribute('aria-selected', 'true');
  });
});
