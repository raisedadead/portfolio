import { describe, expect, it } from 'vite-plus/test';
import { Rope, Wind } from '@/lib/city-rope';
import { isScooter, lengthOf, minutesAt, Road, waitText } from '@/lib/city-traffic';

/** The same numbers in each run. */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** The gaps between each vehicle and the one in front of it in the same path. */
function gapsOf(road: Road) {
  return [false, true].flatMap((isRider) => {
    const path = road.vehicles.filter((vehicle) => isScooter(vehicle) === isRider);
    return path.slice(1).map((vehicle, index) => path[index].at - lengthOf(path[index]) - vehicle.at);
  });
}

/** What a street is like over five minutes. */
const measure = (perMinute: number, jam: number) => {
  const road = new Road(1200, 720, 24, dice(11));
  road.fill(perMinute, jam);
  let lane = 0;
  let riders = 0;
  let covered = 0;
  let standing = 0;
  let steps = 0;
  for (let time = 0; time < 300; time += 1 / 60) {
    road.step(1 / 60, perMinute, jam);
    const mean = (vehicles: typeof road.vehicles) =>
      vehicles.reduce((sum, { speed }) => sum + speed, 0) / Math.max(vehicles.length, 1);
    const queue = road.vehicles.filter((vehicle) => !isScooter(vehicle));
    lane += mean(queue);
    riders += mean(road.vehicles.filter(isScooter));
    covered += queue.reduce((sum, vehicle) => sum + lengthOf(vehicle), 0) / 1200;
    standing += queue.some(({ speed }) => speed < 1) && queue.some(({ speed }) => speed > 12) ? 1 : 0;
    steps += 1;
  }
  return { lane: lane / steps, riders: riders / steps, covered: covered / steps, waves: standing / steps };
};

describe('Road', () => {
  it.each([
    [7, 80, 1],
    [42, 60, 0.65]
  ])('never lets one vehicle touch another (seed %i, %i a minute, jam %f)', (seed, perMinute, jam) => {
    const random = dice(seed);
    const road = new Road(1200, 720, 24, random);
    road.fill(perMinute, jam);
    const kinds = new Set<string>();
    for (let time = 0; time < 900; time += 1 / 60) {
      // A slow frame now and then
      road.step(random() < 0.02 ? 1 / 20 : 1 / 60, perMinute, jam);
      expect(Math.min(...gapsOf(road), 1)).toBeGreaterThan(0);
      expect(new Set(road.vehicles.map(({ id }) => id)).size).toBe(road.vehicles.length);
      expect(Math.max(...road.vehicles.map(({ id }) => id))).toBeLessThan(road.room + road.scooters);
      for (const { kind } of road.vehicles) {
        kinds.add(kind);
      }
    }
    expect([...kinds].toSorted()).toEqual(['auto', 'bus', 'car', 'lorry', 'scooter']);
  });

  it('fills an empty street for a jam one vehicle after the other', () => {
    const road = new Road(1200, 720, 24, dice(5));
    road.fill(80, 1);
    road.clear();
    expect(road.vehicles).toEqual([]);
    const counts: Array<number> = [];
    for (let time = 0; time < 24; time += 0.05) {
      road.gather(0.05, 80, 1);
      expect(road.light).toBe('green');
      expect(Math.min(...gapsOf(road), 1)).toBeGreaterThan(0);
      counts.push(road.vehicles.length);
    }
    expect(Math.max(...counts.slice(1).map((count, index) => count - counts[index]))).toBeLessThanOrEqual(2);
    expect(counts.at(-1)).toBeGreaterThan(12);
  });

  it('stays free of touches when the hour changes from calm to jam and back', () => {
    const road = new Road(1200, 720, 24, dice(9));
    road.fill(20);
    for (let time = 0; time < 900; time += 1 / 60) {
      road.step(1 / 60, 60, Math.max(0, Math.sin(time / 60)));
      expect(Math.min(...gapsOf(road), 1)).toBeGreaterThan(0);
    }
  });

  it('jams at rush hour, moves in waves, and lets the scooters past', () => {
    const rush = measure(80, 1);
    expect(rush.lane).toBeLessThan(15);
    expect(rush.lane).toBeGreaterThan(3);
    expect(rush.covered).toBeGreaterThan(0.75);
    expect(rush.waves).toBeGreaterThan(0.2);
    expect(rush.riders).toBeGreaterThan(1.5 * rush.lane);
    const night = measure(3, 0);
    expect(night.lane).toBeGreaterThan(20);
    expect(night.covered).toBeLessThan(0.2);
  });

  it('stops at red and goes at green', () => {
    const road = new Road(1400, 800, 14, dice(3));
    let crossedAtRed = 0;
    let waited = false;
    for (let time = 0; time < 200; time += 1 / 60) {
      const before = new Map(road.vehicles.map(({ id, at }) => [id, at]));
      road.step(1 / 60, 40);
      if (road.light === 'red') {
        crossedAtRed += road.vehicles.filter(({ id, at }) => at > 800 && (before.get(id) ?? at) <= 800).length;
        waited ||= road.vehicles.some(({ at, speed }) => speed < 1 && at > 780 && at <= 800);
      }
    }
    expect(crossedAtRed).toBe(0);
    expect(waited).toBe(true);
  });
});

describe('the road sign', () => {
  it('takes a few minutes at night and an absurd time in a jam', () => {
    expect(minutesAt(80)).toBeLessThan(6);
    expect(minutesAt(8)).toBeGreaterThan(75);
    expect(minutesAt(0)).toBe(150);
  });

  it.each([
    [4, '4 min'],
    [60, '1 h'],
    [105, '1 h 45 min']
  ])('writes %i as %s', (minutes, words) => {
    expect(waitText(minutes)).toBe(words);
  });
});

describe('Rope', () => {
  const walls = { left: -20, right: 60 };

  it('keeps its length and stays between the walls in any wind', () => {
    const wind = new Wind(dice(5));
    const rope = new Rope({ x: 0, y: 0 }, { x: 0, y: 120 }, 12);
    let widest = 0;
    for (let time = 0; time < 120; time += 1 / 60) {
      wind.step(1 / 60);
      rope.step(1 / 60, wind.now * 260, walls);
      expect(Math.hypot(rope.end.x, rope.end.y)).toBeLessThan(120 * 1.03);
      expect(rope.end.x).toBeGreaterThanOrEqual(walls.left);
      expect(rope.end.x).toBeLessThanOrEqual(walls.right);
      widest = Math.max(widest, Math.abs(rope.end.x));
    }
    expect(widest).toBeGreaterThan(8);
  });

  it('swings after a push, and comes to rest without wind', () => {
    const rope = new Rope({ x: 0, y: 0 }, { x: 0, y: 120 }, 12);
    rope.push({ x: 120, y: 0 });
    let widest = 0;
    for (let time = 0; time < 60; time += 1 / 60) {
      rope.step(1 / 60, 0, walls);
      widest = Math.max(widest, rope.end.x);
    }
    expect(widest).toBeGreaterThan(15);
    expect(Math.abs(rope.end.x)).toBeLessThan(2);
    expect(Math.abs(rope.end.y - 120)).toBeLessThan(1.2);
  });
});
