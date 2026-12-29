import { describe, expect, it } from 'vite-plus/test';
import { siteStage } from '@/lib/skyline';

describe('siteStage', () => {
  it.each([
    [149, 'stuck'],
    [150, 'hanging'],
    [5500, 'free'],
    [10_000, 'done']
  ])('tells the rescue at %i contributions: %s', (count, stage) => {
    expect(siteStage(count, 10_000)).toBe(stage);
  });
});
