import { describe, expect, it } from 'vite-plus/test';
import { FLOOR, litPath, planCity, windowCount } from '@/lib/city';
import type { LayoutName } from '@/lib/city';
import metrics from '@/data/metrics.json';

const names: Array<LayoutName> = ['phone', 'tablet', 'desktop'];
const withCount = (count: number) => ({ ...metrics.contributions, 2027: count });
const counts = [0, 100, 400, 2500, 5000, 8000, 12_000];

const sleepers = (count: number) =>
  planCity(withCount(count), 'desktop').towers.flatMap(({ roof, year }) => (roof === 'sleeper' ? [year] : []));

describe.each(names)('planCity for %s', (name) => {
  it('makes every building as tall as its number, with whole floors', () => {
    const city = planCity(withCount(2600), name);
    for (const tower of city.towers) {
      expect(tower.height / city.floorHeight).toBeCloseTo(tower.count / FLOOR);
      expect(tower.floors).toBe(Math.floor(tower.count / FLOOR));
    }
    expect(Math.max(...city.towers.map(({ height }) => height))).toBeCloseTo(city.tall);
  });

  it('cuts no window with a wall, the roof, or the street', () => {
    for (const count of counts) {
      const city = planCity(withCount(count), name);
      const { width, height, pitch } = city.pane;
      for (const tower of city.towers) {
        for (const row of tower.rows) {
          const block = tower.blocks.find(({ from, to }) => -row.y > from && -row.y < to)!;
          expect(row.columns).toBeGreaterThan(0);
          expect(row.x).toBeGreaterThan(block.x + 1);
          expect(row.x + (row.columns - 1) * pitch + width).toBeLessThan(block.x + block.width - 1);
          expect(row.y + height / 2).toBeLessThan(0);
          expect(row.y - height / 2).toBeGreaterThan(-block.to);
        }
      }
    }
  });

  it('keeps the buildings apart and inside the picture', () => {
    for (const count of counts) {
      const { towers, width } = planCity(withCount(count), name);
      for (const [index, tower] of towers.entries()) {
        expect(tower.x).toBeGreaterThan(index ? towers[index - 1].x + towers[index - 1].width : 0);
        expect(tower.x + tower.width).toBeLessThan(width);
      }
    }
  });

  it('gives the robot room to swing, and the snail a place below the sleeper', () => {
    for (const count of [0, 400, 2500, 5000]) {
      const { site, tall } = planCity(withCount(count), name);
      expect(site.hook.x - site.robot.width / 2).toBeGreaterThan(site.left);
      expect(site.hook.x + site.robot.width / 2).toBeLessThan(site.right);
      expect(-site.snail.y).toBeLessThan(tall);
      expect(site.anchor.y).toBeLessThan(site.hook.y);
    }
  });
});

it('puts the sleeper on the tallest building only', () => {
  expect(sleepers(8000)).toEqual([2026]);
  expect(sleepers(12_000)).toEqual([2027]);
});

it('lights exactly the windows that it is asked for', () => {
  const { towers, pane } = planCity(withCount(0), 'desktop');
  const { rows } = towers[0];
  expect(litPath(rows, pane, () => false)).toBe('');
  expect(litPath(rows, pane, () => true).match(/M/g)).toHaveLength(windowCount(rows));
  expect(litPath(rows, pane, (index) => index === 0)).toBe(`M${rows[0].x} ${rows[0].y}h${pane.width}`);
});
