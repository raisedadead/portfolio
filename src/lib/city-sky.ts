const DAY_MS = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const INDIA_MS = 5.5 * 3_600_000;
const BENGALURU = { latitude: 12.97, longitude: 77.59 };
const TILT = 23.44;

const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180);
const degrees = (radians: number) => (radians * 180) / Math.PI;
const turn = (angle: number) => ((angle % 360) + 360) % 360;

export interface Place {
  /** Degrees above the horizon. */
  altitude: number;
  /** The way over the sky, from 0 in the east to 1 in the west. */
  way: number;
}

export interface Sky {
  mood: 'night' | 'dawn' | 'day' | 'dusk';
  sun: Place;
  moon: Place & {
    /** Degrees from new moon (0) over full moon (180) to the next new moon. */
    phase: number;
  };
}

function placeOf(longitude: number, latitude: number, day: number): Place {
  const ascension = degrees(
    Math.atan2(sin(longitude) * cos(TILT) - Math.tan((latitude * Math.PI) / 180) * sin(TILT), cos(longitude))
  );
  const declination = degrees(Math.asin(sin(latitude) * cos(TILT) + cos(latitude) * sin(TILT) * sin(longitude)));
  const hourAngle = turn(280.16 + 360.9856235 * day + BENGALURU.longitude - ascension + 180) - 180;
  return {
    altitude: degrees(
      Math.asin(
        sin(BENGALURU.latitude) * sin(declination) + cos(BENGALURU.latitude) * cos(declination) * cos(hourAngle)
      )
    ),
    way: (hourAngle + 90) / 180
  };
}

/** The sun and the moon over Bengaluru. Good to about one degree, which is less than the width of the drawn moon. */
export function skyAt(time: number): Sky {
  const day = (time - J2000) / DAY_MS;
  const sunAnomaly = 357.5291 + 0.98560028 * day;
  const sunLongitude = turn(sunAnomaly + 1.9148 * sin(sunAnomaly) + 0.02 * sin(2 * sunAnomaly) + 282.9372);
  const moonLongitude = turn(218.316 + 13.176396 * day + 6.289 * sin(134.963 + 13.064993 * day));
  const sun = placeOf(sunLongitude, 0, day);
  const moon = placeOf(moonLongitude, 5.128 * sin(93.272 + 13.22935 * day), day);

  let mood: Sky['mood'] = 'day';
  if (sun.altitude < -6) {
    mood = 'night';
  } else if (sun.altitude < 9) {
    mood = sun.way < 0.5 ? 'dawn' : 'dusk';
  }
  return { mood, sun, moon: { ...moon, phase: turn(moonLongitude - sunLongitude) } };
}

/** The lit part of a moon with this radius, around 0,0. A growing moon is lit on its right side. */
export function moonPath(phase: number, radius: number) {
  const isGrowing = phase < 180;
  const age = isGrowing ? phase : 360 - phase;
  const side = isGrowing ? 1 : 0;
  const bulge = Math.abs(cos(age)) * radius;
  const inner = age < 90 ? 1 - side : side;
  return `M0 ${-radius}A${radius} ${radius} 0 0 ${side} 0 ${radius}A${bulge.toFixed(1)} ${radius} 0 0 ${inner} 0 ${-radius}Z`;
}

/** The hour in Bengaluru, with its fraction: 14.5 is half past two. */
export const hourAt = (time: number) => ((time + INDIA_MS) % DAY_MS) / 3_600_000;

export function clockAt(time: number) {
  const hour = Math.floor(hourAt(time));
  const minute = Math.floor((hourAt(time) % 1) * 60);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'a.m.' : 'p.m.'}`;
}

/** Reads a curve of [hour, value] points that starts at 0 and ends at 24. */
function read(curve: ReadonlyArray<readonly [number, number]>, hour: number) {
  const next = Math.max(
    1,
    curve.findIndex(([at]) => at > hour)
  );
  const [fromHour, from] = curve[next - 1];
  const [toHour, to] = curve[next];
  return from + ((to - from) * (hour - fromHour)) / (toHour - fromHour);
}

const AWAKE = [
  [0, 0.24],
  [1.5, 0.1],
  [4, 0.06],
  [5.5, 0.16],
  [6.5, 0.32],
  [8, 0.16],
  [10, 0.07],
  [16, 0.07],
  [17.5, 0.2],
  [18.5, 0.58],
  [20, 0.74],
  [22, 0.6],
  [24, 0.24]
] as const;

/** The share of windows with a light on. */
export const lightsAt = (hour: number) => read(AWAKE, hour);

const TRAFFIC = [
  [0, 9],
  [3, 3],
  [6, 14],
  [8.5, 80],
  [10.5, 80],
  [12, 60],
  [15.5, 60],
  [17.5, 85],
  [20, 80],
  [22, 26],
  [24, 9]
] as const;

/** Vehicles that want to use the street, for each minute. */
export const trafficAt = (hour: number) => read(TRAFFIC, hour);

const JAM = [
  [0, 0],
  [6, 0],
  [8.5, 1],
  [10.5, 1],
  [12, 0.65],
  [15.5, 0.7],
  [17, 1],
  [20, 1],
  [21.5, 0.5],
  [22.5, 0.1],
  [24, 0]
] as const;

/** How badly the street is jammed, from 0 to 1. */
export const jamAt = (hour: number) => read(JAM, hour);
