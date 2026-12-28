import { chanceOf, STREET } from './city';
import type { City } from './city';
import { jamAt, moonPath, skyAt, trafficAt } from './city-sky';
import type { Place } from './city-sky';
import { isScooter, Road } from './city-traffic';
import type { Vehicle } from './city-traffic';

/** The road starts a little outside the picture. Traffic keeps left, so on this side it drives to the left. */
const ENTRY = 20;
const STOP_BEFORE_LIGHT = 18;
const UNITS_FOR_EACH_VEHICLE = 52;
/** Scooters pass on the near side of the queue. */
const SCOOTER_PATH = 4.5;
/** From here on, a snail is faster than the traffic. */
const SNAIL_JAM = 0.6;

/** The road as the server draws it and as the browser goes on with it. */
export function openRoad({ width, unit, crossing }: City, hour: number, random?: () => number) {
  const length = width / unit + ENTRY;
  let pick = 700;
  const road = new Road(
    length,
    length - crossing / unit - STOP_BEFORE_LIGHT,
    Math.ceil(length / UNITS_FOR_EACH_VEHICLE),
    () => (random && pick >= 760 ? random() : chanceOf((pick += 1)))
  );
  road.fill(trafficAt(hour), jamAt(hour));
  return road;
}

export const vehiclePlace = ({ width, unit }: City, vehicle: Vehicle) =>
  `translate(${(width / unit + ENTRY - vehicle.at).toFixed(1)} ${STREET.lane + (isScooter(vehicle) ? SCOOTER_PATH : 0)})`;

export const hasSnail = (hour: number) => jamAt(hour) >= SNAIL_JAM;

/** The snail on the kerb, `at` units from the left end of the street. It is larger on a phone, or nobody sees it. */
export const snailPlace = ({ name }: City, at: number) =>
  `translate(${at.toFixed(1)} 1) scale(${name === 'phone' ? 1.7 : 1.15})`;

const CLOUDS = [
  { at: 0.02, height: 0.92, size: 0.8 },
  { at: 0.45, height: 0.6, size: 1 },
  { at: 0.8, height: 0.78, size: 0.65 }
];

/** Where the clouds are after they went this far with the wind. They leave on the right and come back on the left. */
export function cloudPlaces({ sky, unit }: City, way: number) {
  const from = sky.left - 110 * unit;
  const span = sky.right - from + 20 * unit;
  return CLOUDS.map(({ at, height, size }) => {
    const x = from + ((at * span + way * size * unit) % span);
    return `translate(${x.toFixed(1)} ${-Math.round(sky.low + height * (sky.high - sky.low))}) scale(${size * unit * 1.15})`;
  });
}

export function skyMarks(city: City, now: number) {
  const { sky } = city;
  const place = ({ altitude, way }: Place) => {
    const x = sky.left + way * (sky.right - sky.left);
    const y = sky.low + (Math.min(altitude, 65) / 65) * (sky.high - sky.low);
    return `translate(${x.toFixed(1)} ${(-y).toFixed(1)})`;
  };
  const { mood, sun, moon } = skyAt(now);
  return {
    mood,
    sun: place(sun),
    hasSun: sun.altitude > -8,
    moon: place(moon),
    hasMoon: mood === 'night' && moon.altitude > -8,
    moonPath: moonPath(moon.phase, sky.disc),
    clouds: cloudPlaces(city, 0)
  };
}
