import { describe, expect, it } from 'vite-plus/test';
import { visitorOfDay } from '@/lib/cast';

const DAY = 86_400_000;

describe('visitorOfDay', () => {
  it('keeps the same visitor for a whole day', () => {
    expect(visitorOfDay(new Date('2026-03-01T00:00:00Z'))).toBe(visitorOfDay(new Date('2026-03-01T23:59:59Z')));
  });

  it('gives each of the three visitors a turn', () => {
    const seen = Array.from({ length: 3 }, (_, day) => visitorOfDay(new Date(day * DAY)));
    expect(new Set(seen).size).toBe(3);
  });
});
