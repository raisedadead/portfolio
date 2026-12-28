import type { City } from './city';

/** When each piece of the city starts to appear, in seconds, and how long it takes. */
interface Slot {
  from: number;
  time: number;
}

export interface BuildPlan {
  towers: Array<Slot>;
  site: Slot;
  sleeper: Slot;
  total: number;
}

const YEAR_S = 0.15;
/** While the city grows, the street lives this many times faster. */
const LAPSE = 9;
/** The street needs this long at the end to slow down to its usual life, a part of it when all else stands. */
const SLOW_S = 1.7;
const CALM_S = 0.5;

/** One building for each year, the tall ones after a short breath. The hero lands last. */
export function planBuild({ towers, tall }: Pick<City, 'towers' | 'tall'>): BuildPlan {
  const low = towers.length - 2;
  const slots = towers.map(({ height }, index) => ({
    from: index * YEAR_S + (index < low ? 0 : 0.25) + (index === low + 1 ? 0.4 : 0),
    time: 0.5 + 0.5 * (height / tall)
  }));
  const end = Math.max(...slots.map(({ from, time }) => from + time));
  const sleeper = { from: end - 0.1, time: 0.55 };
  return {
    towers: slots,
    site: { from: slots[low + 1].from, time: 0.5 },
    sleeper,
    total: sleeper.from + sleeper.time + CALM_S
  };
}

/** How far a piece is at this time, from 0 to 1. */
export const partAt = (time: number, { from, time: length }: Slot) => Math.min(Math.max((time - from) / length, 0), 1);

/** How fast the time goes in the street. The first vehicles rush through, and the last ones arrive as usual. */
export function lapseAt(time: number, total: number) {
  const left = partAt(total - time, { from: 0, time: SLOW_S });
  return 1 + (LAPSE - 1) * left * left * (3 - 2 * left);
}

export const easeOut = (part: number) => 1 - (1 - part) ** 3;

/** A building comes out of the ground, stretches a bit too far, is squashed, and stands. A tall one gives less. */
export function riseAt(part: number, give = 1) {
  const up = easeOut(Math.min(part / 0.6, 1));
  const after = Math.max(0, (part - 0.4) / 0.6);
  const spring = part < 1 ? Math.sin(after * Math.PI * 2) * (1 - after) * 0.14 * give : 0;
  return { up, tall: 1 + spring, wide: 1 - spring * 0.6 };
}

/** The height of something that falls and bounces once, from 1 to 0. */
export function fallAt(part: number) {
  if (part < 0.6) {
    return 1 - (part / 0.6) ** 2;
  }
  const bounce = (part - 0.6) / 0.4;
  return 0.12 * 4 * bounce * (1 - bounce);
}
