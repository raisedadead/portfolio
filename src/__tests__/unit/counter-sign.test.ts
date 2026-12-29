import { describe, expect, it } from 'vite-plus/test';
import { drumsAt, swing } from '@/lib/counter-sign';

describe('drumsAt', () => {
  it('shows a whole number with every drum at rest', () => {
    expect(drumsAt(5262, 4)).toEqual([
      { digit: 5, turn: 0 },
      { digit: 2, turn: 0 },
      { digit: 6, turn: 0 },
      { digit: 2, turn: 0 }
    ]);
  });

  it('turns only the last drum between two numbers', () => {
    expect(drumsAt(5261.5, 4).map(({ turn }) => turn)).toEqual([0, 0, 0, 0.5]);
  });

  it('takes the next drums along when a drum goes from nine to zero', () => {
    expect(drumsAt(5299.25, 4)).toEqual([
      { digit: 5, turn: 0 },
      { digit: 2, turn: 0.25 },
      { digit: 9, turn: 0.25 },
      { digit: 9, turn: 0.25 }
    ]);
  });

  it('starts a new drum from an empty place', () => {
    expect(drumsAt(999.5, 4)[0]).toEqual({ digit: 0, turn: 0.5 });
  });
});

const after = (seconds: number, start: { angle: number; speed: number }) => {
  let state = start;
  for (let time = 0; time < seconds; time += 1 / 60) {
    state = swing(state, 1 / 60);
  }
  return state;
};

describe('swing', () => {
  it('comes back through the middle and rests within five seconds', () => {
    const start = { angle: 0.12, speed: 0 };
    expect(after(0.7, start).angle).toBeLessThan(0);
    const end = after(5, start);
    expect(Math.abs(end.angle)).toBeLessThan(0.003);
  });

  it('never swings wider than it started, also with long frames', () => {
    let state = { angle: 0.12, speed: 0 };
    for (let frame = 0; frame < 200; frame++) {
      state = swing(state, 1 / 20);
      expect(Math.abs(state.angle)).toBeLessThanOrEqual(0.121);
    }
  });
});
