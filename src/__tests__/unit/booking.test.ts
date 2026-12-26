import { getCalApi } from '@calcom/embed-react';
import { fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { installBooking } from '@/lib/booking';

const cal = vi.fn();

vi.mock('@calcom/embed-react', () => ({ getCalApi: vi.fn(() => Promise.resolve(cal)) }));

describe('installBooking', () => {
  let uninstall: () => void;

  beforeEach(() => {
    vi.mocked(getCalApi).mockClear();
    cal.mockClear();
    document.body.innerHTML = '<button data-book-meeting><span>Book</span></button><a href="#x">Other</a>';
    uninstall = installBooking(document);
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
});
