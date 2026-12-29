import { describe, expect, it } from 'vite-plus/test';
import { clockAt, hourAt, jamAt, lightsAt, skyAt, trafficAt } from '@/lib/city-sky';

const india = (text: string) => Date.parse(`${text}+05:30`);

describe('the clock of Bengaluru', () => {
  it.each([
    ['2026-12-28T00:05:00', '12:05 a.m.'],
    ['2026-12-28T12:00:00', '12:00 p.m.'],
    ['2026-12-28T16:12:59', '4:12 p.m.']
  ])('reads %s as %s', (time, clock) => {
    expect(clockAt(india(time))).toBe(clock);
  });

  it('gives the hour with its fraction', () => {
    expect(hourAt(india('2026-12-28T14:30:00'))).toBeCloseTo(14.5);
  });
});

describe('skyAt', () => {
  it.each([
    ['2026-12-28T03:00:00', 'night'],
    ['2026-12-28T06:55:00', 'dawn'],
    ['2026-12-28T13:00:00', 'day'],
    ['2026-12-28T17:50:00', 'dusk'],
    ['2026-12-28T20:00:00', 'night']
  ])('%s is %s', (time, mood) => {
    expect(skyAt(india(time)).mood).toBe(mood);
  });

  it('brings the sun up and down at the times of the almanac', () => {
    // Bengaluru, 21 June 2026: sunrise 5:54, sunset 6:48 in the evening.
    expect(Math.abs(skyAt(india('2026-06-21T05:54:00')).sun.altitude)).toBeLessThan(1.5);
    expect(Math.abs(skyAt(india('2026-06-21T18:48:00')).sun.altitude)).toBeLessThan(1.5);
  });

  it('moves the sun from the east to the west', () => {
    expect(skyAt(india('2026-12-28T08:00:00')).sun.way).toBeLessThan(0.3);
    expect(skyAt(india('2026-12-28T12:20:00')).sun.way).toBeCloseTo(0.5, 1);
    expect(skyAt(india('2026-12-28T17:00:00')).sun.way).toBeGreaterThan(0.75);
  });

  it('knows the moon', () => {
    // A total lunar eclipse needs a full moon, a total solar eclipse a new one.
    expect(Math.abs(skyAt(Date.parse('2026-03-03T11:38:00Z')).moon.phase - 180)).toBeLessThan(3);
    const { phase } = skyAt(Date.parse('2026-08-12T17:37:00Z')).moon;
    expect(Math.min(phase, 360 - phase)).toBeLessThan(3);
  });
});

it('keeps the lights and the traffic in step with the day', () => {
  expect(lightsAt(20)).toBeGreaterThan(5 * lightsAt(4));
  expect(jamAt(9)).toBe(1);
  expect(jamAt(3)).toBe(0);
  expect(trafficAt(9)).toBeGreaterThan(5 * trafficAt(3));
  for (let hour = 0; hour < 24; hour += 0.25) {
    expect(lightsAt(hour)).toBeGreaterThan(0);
    expect(lightsAt(hour)).toBeLessThan(1);
    expect(trafficAt(hour)).toBeGreaterThan(0);
    expect(jamAt(hour)).toBeGreaterThanOrEqual(0);
    expect(jamAt(hour)).toBeLessThanOrEqual(1);
  }
});
