import { describe, expect, it } from 'vite-plus/test';
import { castOfDay } from '@/lib/cast';

const DAY = 86_400_000;

describe('castOfDay', () => {
  it('keeps the same cast for a whole day', () => {
    expect(castOfDay(new Date('2026-03-01T00:00:00Z'))).toEqual(castOfDay(new Date('2026-03-01T23:59:59Z')));
  });

  it('never shows one character twice on a page', () => {
    for (let day = 0; day < 40; day++) {
      const cast = Object.values(castOfDay(new Date(day * DAY)));
      expect(new Set(cast).size).toBe(cast.length);
    }
  });

  it('gives all ten characters a turn', () => {
    const seen = Array.from({ length: 12 }, (_, day) => Object.values(castOfDay(new Date(day * DAY)))).flat();
    expect(new Set(seen).size).toBe(10);
  });
});
