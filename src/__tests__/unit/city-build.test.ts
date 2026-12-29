import { describe, expect, it } from 'vite-plus/test';
import metrics from '@/data/metrics.json';
import { planCity } from '@/lib/city';
import { fallAt, lapseAt, partAt, planBuild, riseAt } from '@/lib/city-build';

describe('planBuild', () => {
  it.each([0, 2500, 12_000])('goes year by year and ends in under four seconds, with %i in 2027', (count) => {
    const plan = planBuild(planCity({ ...metrics.contributions, 2027: count }, 'desktop'));
    const starts = plan.towers.map(({ from }) => from);
    expect(starts).toEqual(starts.toSorted((a, b) => a - b));
    expect(starts[0]).toBe(0);
    const lastTower = Math.max(...plan.towers.map(({ from, time }) => from + time));
    expect(plan.sleeper.from + plan.sleeper.time).toBeGreaterThan(lastTower);
    expect(plan.total).toBeGreaterThanOrEqual(plan.sleeper.from + plan.sleeper.time);
    expect(plan.total).toBeLessThan(4);
  });
});

it('lets the street live fast at first and slows it down without a jolt', () => {
  const speeds = Array.from({ length: 41 }, (_, step) => lapseAt(step / 10, 4));
  expect(speeds[0]).toBeGreaterThan(5);
  expect(speeds.at(-1)).toBe(1);
  expect(speeds).toEqual(speeds.toSorted((a, b) => b - a));
  expect(speeds.at(-2)! - speeds.at(-1)!).toBeLessThan(0.2);
});

it('leaves every piece exactly at its place', () => {
  expect(partAt(99, { from: 1, time: 1 })).toBe(1);
  expect(riseAt(1)).toEqual({ up: 1, tall: 1, wide: 1 });
  expect(fallAt(1)).toBeCloseTo(0);
  expect(riseAt(0).up).toBe(0);
  expect(fallAt(0)).toBe(1);
});
