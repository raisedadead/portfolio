import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { installScrollTop } from '@/lib/scroll-top';

const setScroll = (top: number) => {
  Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
  window.dispatchEvent(new Event('scroll'));
};

describe('installScrollTop', () => {
  beforeEach(() => {
    setScroll(0);
    window.scrollTo = vi.fn();
    document.body.innerHTML = '<button data-scroll-top hidden>Top</button>';
  });

  it('shows the button only after the visitor scrolls down', () => {
    const uninstall = installScrollTop();
    const button = document.querySelector('button')!;
    expect(button.hidden).toBe(true);
    setScroll(400);
    expect(button.hidden).toBe(false);
    setScroll(0);
    expect(button.hidden).toBe(true);
    uninstall();
  });

  it('scrolls to the top when pressed', () => {
    const uninstall = installScrollTop();
    setScroll(400);
    document.querySelector('button')!.click();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
    uninstall();
  });
});
