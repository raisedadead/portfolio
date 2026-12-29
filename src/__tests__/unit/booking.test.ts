import { getCalApi } from '@calcom/embed-react';
import { fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { installBooking } from '@/lib/booking';

const cal = vi.fn();
const leave = vi.fn();

vi.mock('@calcom/embed-react', () => ({ getCalApi: vi.fn(() => Promise.resolve(cal)) }));

describe('installBooking', () => {
  let uninstall: () => void;

  beforeEach(() => {
    vi.mocked(getCalApi).mockClear();
    cal.mockClear();
    leave.mockClear();
    document.body.innerHTML = '<button data-book-meeting><span>Book</span></button><a href="#x">Other</a>';
    uninstall = installBooking(document, leave);
  });

  afterEach(() => uninstall());

  it('does not load the Cal.com embed before the visitor shows intent', () => {
    fireEvent.pointerOver(document.querySelector('a')!);
    expect(getCalApi).not.toHaveBeenCalled();
  });

  it('loads the Cal.com embed once on hover and focus', async () => {
    fireEvent.pointerOver(document.querySelector('span')!);
    fireEvent.focusIn(document.querySelector('button')!);
    await waitFor(() => expect(cal).toHaveBeenCalledWith('ui', expect.any(Object)));
    expect(getCalApi).toHaveBeenCalledTimes(1);
  });

  it('opens the booking modal on click', async () => {
    fireEvent.click(document.querySelector('span')!);
    await waitFor(() =>
      expect(cal).toHaveBeenCalledWith('modal', { calLink: 'mrugesh/meet', config: { layout: 'month_view' } })
    );
  });

  it('opens the booking page when an ad blocker stops the script of Cal.com, and can load it later', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const script = document.createElement('script');
    script.type = 'text/plain';
    script.src = 'https://app.cal.com/embed/embed.js';
    const loadsFine = vi.mocked(getCalApi).getMockImplementation()!;
    vi.mocked(getCalApi).mockImplementationOnce(() => {
      document.head.insertAdjacentElement('beforeend', script);
      return loadsFine('');
    });
    fireEvent.click(document.querySelector('button')!);
    await waitFor(() => expect(getCalApi).toHaveBeenCalledOnce());
    await new Promise<void>((resolve) => {
      setTimeout(resolve);
    });
    expect(leave).not.toHaveBeenCalled();
    fireEvent.error(script);
    await waitFor(() => expect(leave).toHaveBeenCalledExactlyOnceWith('/meet'));
    expect(script.isConnected).toBe(false);
    fireEvent.click(document.querySelector('button')!);
    await waitFor(() => expect(cal).toHaveBeenCalledWith('modal', expect.any(Object)));
    warn.mockRestore();
  });

  it('opens the booking page, and tries again on the next click, after the calendar did not load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(getCalApi).mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(document.querySelector('button')!);
    await waitFor(() => expect(leave).toHaveBeenCalledExactlyOnceWith('/meet'));
    expect(warn).toHaveBeenCalledOnce();
    expect(cal).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector('button')!);
    await waitFor(() => expect(cal).toHaveBeenCalledWith('modal', expect.any(Object)));
    warn.mockRestore();
  });
});
