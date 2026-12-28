import { hasPlank, siteStage } from './skyline';
import type { SiteStage } from './skyline';

/** Every floor of a building stands for this many contributions. */
export const FLOOR = 250;

export type LayoutName = 'phone' | 'tablet' | 'desktop';

interface Layout {
  width: number;
  /** The height of the tallest building. */
  tall: number;
  /** The scale of the small things: roofs, cars, lamps. */
  unit: number;
  margin: number;
  gap: number;
  /** Where the two last years start. */
  column: number;
  wide: number;
  narrow: number;
  snail: number;
  robot: number;
  rope: number;
  thief: number;
  pane: { width: number; height: number; pitch: number; frame: number };
  sky: { left: number; right: number; low: number; high: number; disc: number };
}

/** The numbers are pixels at the usual width of each layout. The picture scales from there. */
const LAYOUTS: Record<LayoutName, Layout> = {
  phone: {
    width: 336,
    tall: 392,
    unit: 0.55,
    margin: 8,
    gap: 3,
    column: 171,
    wide: 90,
    narrow: 60,
    snail: 50,
    robot: 36,
    rope: 74,
    thief: 34,
    pane: { width: 3.5, height: 4.5, pitch: 6, frame: 0 },
    sky: { left: 24, right: 150, low: 170, high: 345, disc: 40 }
  },
  tablet: {
    width: 720,
    tall: 470,
    unit: 0.8,
    margin: 16,
    gap: 9,
    column: 452,
    wide: 136,
    narrow: 98,
    snail: 80,
    robot: 54,
    rope: 100,
    thief: 54,
    pane: { width: 6, height: 6.5, pitch: 11, frame: 1 },
    sky: { left: 60, right: 660, low: 190, high: 340, disc: 58 }
  },
  desktop: {
    width: 1182,
    tall: 672,
    unit: 1,
    margin: 14,
    gap: 14,
    column: 889,
    wide: 158,
    narrow: 112,
    snail: 96,
    robot: 62,
    rope: 128,
    thief: 68,
    pane: { width: 8, height: 9, pitch: 15, frame: 1.5 },
    sky: { left: 960, right: 1125, low: 250, high: 745, disc: 92 }
  }
};

export const isLayoutName = (name: string | undefined): name is LayoutName => name !== undefined && name in LAYOUTS;

/** Below the ground line: the kerb, the road, and the band with the years. All in units. */
export const STREET = { kerb: 7, lane: 38, end: 44, total: 78 };

const ROOFS = ['tank', 'flag', 'dish', 'laundry', 'mast', 'tank', 'garden', 'dish'] as const;
const STEPPED = new Set([1, 4, 7]);
const WALLS = 4;

export interface Block {
  x: number;
  width: number;
  /** Measured from the ground. */
  from: number;
  to: number;
}

export interface WindowRow {
  x: number;
  y: number;
  columns: number;
}

export interface Tower {
  year: number;
  count: number;
  x: number;
  width: number;
  height: number;
  floors: number;
  wall: number;
  blocks: Array<Block>;
  rows: Array<WindowRow>;
  roof: (typeof ROOFS)[number] | 'sleeper' | 'steel';
  /** The wall that carries the number. A narrow building has none. */
  sign?: { x: number; y: number; width: number; height: number };
}

export interface Site {
  stage: SiteStage;
  hasPlank: boolean;
  plankEnd: number;
  /** The wall that the snail climbs, and the edge of the panel. */
  left: number;
  right: number;
  height: number;
  snail: { x: number; y: number; width: number; height: number };
  /** Where the cable leaves the snail. */
  anchor: { x: number; y: number };
  /** Where the cable holds the robot: the ball on its head. */
  hook: { x: number; y: number };
  robot: { width: number; height: number };
  thief: { x: number; y: number; size: number };
}

export interface City extends Layout {
  name: LayoutName;
  floorHeight: number;
  /** Room above the ground line and below it. */
  top: number;
  bottom: number;
  towers: Array<Tower>;
  /** The place of the traffic light. */
  crossing: number;
  site: Site;
}

/** Floors that carry the number of the tallest building, and the floors between them and the sleeper. */
const BIG_SIGN = 3;
const SIGN_DROPS = [5, 11, 17];

/** Hangs the number below the cape of the sleeper, where the thief on its plank does not stand in front of it. */
function dropOf(floors: number, floorHeight: number, thief: { from: number; to: number }) {
  const isFree = (drop: number) => {
    const top = (floors - drop) * floorHeight;
    return top < thief.from || top - BIG_SIGN * floorHeight > thief.to;
  };
  return SIGN_DROPS.find(isFree) ?? SIGN_DROPS[0];
}

const round = (value: number) => Math.round(value * 10) / 10;

function blocksOf(x: number, width: number, height: number, stepAt: number, step: number): Array<Block> {
  if (!step || stepAt <= 0) {
    return [{ x, width, from: 0, to: height }];
  }
  return [
    { x, width, from: 0, to: stepAt },
    { x: x + step, width: width - 2 * step, from: stepAt, to: height }
  ];
}

function planTower(
  { pane, unit }: Layout,
  floorHeight: number,
  place: { x: number; width: number },
  { year, count, index, roof, signDrop }: Pick<Tower, 'year' | 'count' | 'roof'> & { index: number; signDrop: number }
): Tower {
  const { x, width } = place;
  const floors = Math.floor(count / FLOOR);
  const height = (count / FLOOR) * floorHeight;
  const isStepped = roof !== 'steel' && roof !== 'sleeper' && STEPPED.has(index % ROOFS.length);
  const step = isStepped ? Math.max(pane.pitch * 0.5, width * 0.12) : 0;
  const blocks = blocksOf(x, width, height, (floors - 2) * floorHeight, step);

  const hasSign = width >= 40 && floors >= (roof === 'steel' ? 3 : 4);
  const signTop = floors - signDrop;
  const signFloors = roof === 'sleeper' ? BIG_SIGN : 2;
  const rows: Array<WindowRow> = [];
  for (let floor = 1; floor < floors; floor += 1) {
    if (hasSign && floor >= signTop - signFloors && floor < signTop) {
      continue;
    }
    const middle = (floor + 0.5) * floorHeight;
    const block = middle > blocks[0].to ? blocks[1] : blocks[0];
    // A bare strip of wall stays free on both sides.
    const columns = Math.floor((block.width - pane.width + 0.1 * pane.pitch) / pane.pitch);
    const used = columns * pane.pitch - (pane.pitch - pane.width);
    rows.push({ x: round(block.x + (block.width - used) / 2), y: round(-middle), columns });
  }
  const top = blocks.at(-1) ?? blocks[0];
  return {
    year,
    count,
    x,
    width,
    height,
    floors,
    wall: index % WALLS,
    blocks,
    rows,
    roof,
    sign: hasSign
      ? {
          x: top.x + 5 * unit,
          y: -signTop * floorHeight + 2 * unit,
          width: top.width - 10 * unit,
          height: signFloors * floorHeight - 4 * unit
        }
      : undefined
  };
}

function planSite(layout: Layout, count: number, tallest: number, height: number, left: number, lot: number): Site {
  const stage = siteStage(count, tallest);
  const robot = { width: layout.robot, height: layout.robot * 1.241 };
  const snail = { width: layout.snail, height: layout.snail * 1.575 };
  const x = left + snail.width * 0.466;
  const isStuck = stage === 'stuck';
  const foot = isStuck ? -robot.height * 0.08 : height + (stage === 'free' ? 0 : 14 * layout.unit);
  const hook = foot + robot.height * 0.93;
  // The snail stops below the roof, where the hero sleeps.
  const anchor = Math.min(hook + layout.rope * (isStuck ? 1.5 : 1), layout.tall - snail.height - 24 * layout.unit);
  return {
    stage,
    hasPlank: hasPlank(count),
    plankEnd: lot + layout.narrow * 0.45,
    left,
    right: layout.width - 3,
    height,
    snail: { x: left - 1, y: -(anchor - snail.height * 0.06) - snail.height, ...snail },
    anchor: { x, y: -anchor },
    hook: { x: stage === 'free' ? lot + layout.narrow * 0.58 : x, y: -hook },
    robot,
    thief: {
      x: lot - layout.thief * (hasPlank(count) ? 1.05 : 1.12),
      y: -(hasPlank(count) ? height + 6 * layout.unit : 0) - layout.thief,
      size: layout.thief
    }
  };
}

/** Plans the whole picture from the numbers. The ground is at y = 0, and up is negative. */
export function planCity(contributions: Record<string, number>, name: LayoutName): City {
  const layout = LAYOUTS[name];
  const years = Object.entries(contributions)
    .map(([year, count]) => ({ year: Number(year), count }))
    .toSorted((a, b) => a.year - b.year);
  const tallest = Math.max(...years.map(({ count }) => count));
  const newest = years.at(-1) ?? years[0];
  const floorHeight = (layout.tall * FLOOR) / tallest;
  const isDone = siteStage(newest.count, tallest) === 'done';
  const low = years.length - 2;
  const lowWidth = (layout.column - layout.gap - layout.margin - (low - 1) * layout.gap) / low;
  const bigWidth = isDone ? layout.narrow : layout.wide;
  const lot = layout.column + bigWidth + 8 * layout.unit;

  const places = years.map((_, index) => {
    if (index < low) {
      return { x: layout.margin + index * (lowWidth + layout.gap), width: lowWidth };
    }
    return index === low
      ? { x: layout.column, width: bigWidth }
      : { x: lot, width: layout.width - layout.margin * 0.7 - lot };
  });
  const newestHeight = (newest.count / FLOOR) * floorHeight;
  const thief = isDone
    ? { from: 0, to: 0 }
    : { from: newestHeight - floorHeight, to: newestHeight + layout.thief * 1.15 };
  const towers = years.map(({ year, count }, index) => {
    const open = year === newest.year && !isDone ? 'steel' : ROOFS[index % ROOFS.length];
    return planTower(layout, floorHeight, places[index], {
      year,
      count,
      index,
      roof: count === tallest ? 'sleeper' : open,
      signDrop: count === tallest ? dropOf(Math.floor(count / FLOOR), floorHeight, thief) : 0
    });
  });

  return {
    ...layout,
    name,
    floorHeight,
    top: layout.tall + 60 * layout.unit,
    bottom: STREET.total * layout.unit,
    towers,
    crossing: places[3].x + places[3].width + layout.gap / 2,
    site: planSite(layout, newest.count, tallest, newestHeight, layout.column + bigWidth, lot)
  };
}

/** A fixed pick between 0 and 1 for each window, so that the server and the browser light the same ones. */
export const chanceOf = (index: number) => {
  const wave = Math.sin((index + 1) * 12.9898) * 43_758.5453;
  return wave - Math.floor(wave);
};

/** Blocks of a far part of the town, as one shape. */
export function farPath({ width, unit }: City) {
  let path = 'M0 0';
  let x = 0;
  for (let index = 0; x < width; index += 1) {
    const height = (70 + chanceOf(index + 50) * 130) * unit * (index % 5 === 2 ? 1.35 : 1);
    x += (26 + chanceOf(index) * 40) * unit;
    path += `V${-Math.round(height)}H${Math.round(x)}`;
  }
  return `${path}V0Z`;
}

export const windowCount = (rows: Array<WindowRow>) => rows.reduce((sum, { columns }) => sum + columns, 0);

/** Draws windows as short thick lines: one line for each lit window. */
export function litPath(rows: Array<WindowRow>, { pitch, width }: Layout['pane'], isLit: (index: number) => boolean) {
  let index = 0;
  let path = '';
  for (const { x, y, columns } of rows) {
    for (let column = 0; column < columns; column += 1) {
      if (isLit(index)) {
        path += `M${round(x + column * pitch)} ${y}h${width}`;
      }
      index += 1;
    }
  }
  return path;
}

/** One line for each floor. The dashes of the line are the windows. */
export function panePath(rows: Array<WindowRow>, { pitch, width, frame }: Layout['pane'], isFrame = false) {
  const edge = isFrame ? frame : 0;
  return rows
    .map(({ x, y, columns }) => `M${round(x - edge)} ${y}h${round(columns * pitch - (pitch - width) + 2 * edge)}`)
    .join('');
}
