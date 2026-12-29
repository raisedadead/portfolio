import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { PLAY_MS, playWhenSeen } from '@/lib/live-art';

let see: (isIntersecting: boolean) => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
        see = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {}
      disconnect() {}
    }
  );
  document.body.innerHTML = '<section><div data-live-art></div></section>';
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const isPlaying = () => document.querySelector('[data-live-art]')!.classList.contains('playing');

describe('playWhenSeen', () => {
  it('plays when the visitor sees the picture, and rests in five seconds', () => {
    playWhenSeen(document);
    see(false);
    expect(isPlaying()).toBe(false);
    see(true);
    expect(isPlaying()).toBe(true);
    vi.advanceTimersByTime(PLAY_MS);
    expect(isPlaying()).toBe(false);
  });

  it('plays again when the pointer comes to the panel, until it is stopped', () => {
    const stop = playWhenSeen(document);
    const panel = document.querySelector('section')!;
    panel.dispatchEvent(new Event('pointerenter'));
    expect(isPlaying()).toBe(true);
    stop();
    expect(isPlaying()).toBe(false);
    panel.dispatchEvent(new Event('pointerenter'));
    expect(isPlaying()).toBe(false);
  });

  it('hides a picture until all of its pieces are there', async () => {
    const art = document.querySelector('[data-live-art]')!;
    art.innerHTML = '<img loading="lazy" /><img loading="lazy" />';
    const [base, piece] = art.querySelectorAll('img');
    for (const image of [base, piece]) {
      Object.defineProperty(image, 'complete', { value: false });
      Object.defineProperty(image, 'loading', { value: 'lazy' });
    }
    playWhenSeen(document);
    piece.dispatchEvent(new Event('load'));
    await vi.advanceTimersByTimeAsync(0);
    expect(art.classList.contains('partial')).toBe(true);
    base.dispatchEvent(new Event('error'));
    await vi.advanceTimersByTimeAsync(0);
    expect(art.classList.contains('partial')).toBe(false);
  });
});
