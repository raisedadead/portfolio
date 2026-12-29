import { formatDate } from '@/lib/formatDate';
import { expect, it } from 'vite-plus/test';

it('pads the day to two digits', () => {
  expect(formatDate(new Date('2025-10-01T00:00:00Z'))).toBe('Oct 01, 2025');
});

it('gives the UTC day in every time zone', () => {
  expect(formatDate(new Date('2025-09-02T00:00:00.000Z'))).toBe('Sep 02, 2025');
  expect(formatDate(new Date('2025-09-02T23:59:59.999Z'))).toBe('Sep 02, 2025');
});
