import { chanceOf, isLayoutName, litPath, planCity, windowCount } from './city';
import type { City } from './city';
import { easeOut, fallAt, lapseAt, partAt, planBuild, riseAt } from './city-build';
import { Rope, ropePath, Wind } from './city-rope';
import { clockAt, hourAt, jamAt, lightsAt, trafficAt } from './city-sky';
import { cloudPlaces, hasSnail, openRoad, skyMarks, snailPlace, vehiclePlace } from './city-stage';
import { minutesAt, waitText } from './city-traffic';
import { whileSeen } from './live';
import { originIn } from './pressed';

const MINUTE_MS = 60_000;
const LINKS = 16;
/** One window for each `LOOK_S` is asked if its light is still right for this hour. */
const LOOK_S = 0.35;
/** The road sign is as slow as a real one. */
const SIGN_S = 5;
/** In the fast time of the build, the street goes on in steps that no driver can miss. */
const DRIVE_S = 0.05;
const SNAIL_SPEED = 26;
const SNAIL_REST_S = 25;
/** The city builds itself when its street is this near to the lower edge of the screen. */
const BUILD_FROM = '0px 0px 90px';

/** A part that the picture always has. */
function part<T extends Element = SVGElement>(root: Element, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) {
    throw new Error(`The city has no ${selector}`);
  }
  return found;
}

type Step = (seconds: number, wind: number) => void;

const all = <T extends Element = SVGElement>(root: Element, selector: string) => [
  ...root.querySelectorAll<T>(selector)
];

function paintSky(panel: HTMLElement, scene: Element, city: City) {
  const now = Date.now();
  const marks = skyMarks(city, now);
  panel.dataset.mood = marks.mood;
  part<HTMLElement>(panel, '[data-clock]').textContent = clockAt(now);
  for (const [name, place, isUp] of [
    ['sun', marks.sun, marks.hasSun],
    ['moon', marks.moon, marks.hasMoon]
  ] as const) {
    const disc = part(scene, `[data-${name}]`);
    disc.setAttribute('transform', place);
    disc.style.display = isUp ? '' : 'none';
  }
  part(scene, '.moon').setAttribute('d', marks.moonPath);
}

/** People come home, switch a light on, and go to bed. */
function lightWindows(scene: Element, city: City): Step {
  const share = lightsAt(hourAt(Date.now()));
  const houses = all(scene, '[data-lights]').map((path) => {
    const index = Number(path.dataset.lights);
    const { rows } = city.towers[index];
    const lit = Array.from({ length: windowCount(rows) }, (_, at) => chanceOf(at + index * 997) < share);
    const draw = () =>
      path.setAttribute(
        'd',
        litPath(rows, city.pane, (at) => lit[at])
      );
    draw();
    return { lit, draw };
  });
  const total = houses.reduce((sum, { lit }) => sum + lit.length, 0);
  let wait = 0;
  return (seconds) => {
    wait += seconds;
    if (wait < LOOK_S) {
      return;
    }
    wait = 0;
    let pick = Math.floor(Math.random() * total);
    let index = 0;
    while (pick >= houses[index].lit.length) {
      pick -= houses[index].lit.length;
      index += 1;
    }
    const house = houses[index];
    const isLit = Math.random() < lightsAt(hourAt(Date.now()));
    if (house.lit[pick] !== isLit) {
      house.lit[pick] = isLit;
      house.draw();
    }
  };
}

function driveTraffic(scene: Element, city: City) {
  const road = openRoad(city, hourAt(Date.now()), Math.random);
  const slots = all(scene, '[data-vehicle]');
  const lamp = part(scene, '[data-light]');
  const sign = scene.querySelector('[data-wait]');
  const shown = new Set<number>();
  let signWait = 0;
  const draw = () => {
    const here = new Set(road.vehicles.map(({ id }) => id));
    for (const id of shown) {
      if (!here.has(id)) {
        slots[id].setAttribute('transform', 'translate(-999)');
        shown.delete(id);
      }
    }
    for (const vehicle of road.vehicles) {
      const slot = slots[vehicle.id];
      if (!shown.has(vehicle.id)) {
        slot.setAttribute('href', `#city-${vehicle.kind}`);
        shown.add(vehicle.id);
      }
      slot.setAttribute('transform', vehiclePlace(city, vehicle));
    }
    if (lamp.dataset.light !== road.light) {
      lamp.dataset.light = road.light;
    }
  };
  const readSign = () => {
    if (sign) {
      sign.textContent = waitText(minutesAt(road.pace));
    }
  };
  for (const slot of slots) {
    slot.setAttribute('transform', 'translate(-999)');
  }
  draw();
  readSign();
  const step: Step = (seconds) => {
    const hour = hourAt(Date.now());
    road.step(seconds, trafficAt(hour), jamAt(hour));
    draw();
    signWait += seconds;
    if (signWait > SIGN_S) {
      signWait = 0;
      readSign();
    }
  };
  return {
    step,
    clear: () => {
      road.clear();
      draw();
    },
    gather: (seconds: number) => {
      const hour = hourAt(Date.now());
      const times = Math.ceil(seconds / DRIVE_S);
      for (let time = 0; time < times; time += 1) {
        road.gather(seconds / times, trafficAt(hour), jamAt(hour));
      }
      draw();
    },
    fill: () => {
      const hour = hourAt(Date.now());
      road.clear();
      road.fill(trafficAt(hour), jamAt(hour));
      draw();
    }
  };
}

/** A snail on the kerb. In the worst hours it is the fastest thing on the street. */
function walkSnail(scene: Element, city: City) {
  const snail = part(scene, '[data-walker]');
  const start = city.width / city.unit + 10;
  let at = start * 0.62;
  let rest = 0;
  let isOut = hasSnail(hourAt(Date.now()));
  const draw = () => snail.setAttribute('transform', isOut ? snailPlace(city, at) : 'translate(-999)');
  draw();
  const step: Step = (seconds) => {
    if (isOut) {
      at -= SNAIL_SPEED * seconds;
      isOut = at > -50;
      draw();
      return;
    }
    rest += seconds;
    if (rest > SNAIL_REST_S && hasSnail(hourAt(Date.now()))) {
      rest = 0;
      at = start;
      isOut = true;
    }
  };
  return {
    step,
    /** It comes into the picture from the edge. */
    restart: () => {
      at = start;
      draw();
    }
  };
}

const show = (item: SVGElement | null, isShown: boolean) => {
  if (item) {
    item.style.visibility = isShown ? '' : 'hidden';
  }
};

/** Scales a piece around `middle` on the ground, and moves it down. */
const put = (item: Element, middle: number, wide: number, tall: number, down: number) =>
  item.setAttribute(
    'transform',
    `translate(${(middle * (1 - wide)).toFixed(1)} ${down.toFixed(1)}) scale(${wide.toFixed(3)} ${tall.toFixed(3)})`
  );

/**
 * Builds the city in a few seconds, year by year. Each step takes the seconds and says if the city stands. `finish` puts
 * every piece at its final place.
 */
function buildCity(scene: Element, city: City) {
  const plan = planBuild(city);
  const towers = all(scene, '[data-tower]').map((tower, index) => ({
    tower,
    label: all(scene, '[data-label]')[index],
    words: tower.querySelector('[data-count-up]'),
    middle: Number(tower.dataset.middle),
    height: city.towers[index].height + 60 * city.unit,
    count: city.towers[index].count,
    slot: plan.towers[index]
  }));
  const site = scene.querySelector<SVGElement>('[data-site]');
  const sleeper = scene.querySelector<SVGElement>('[data-sleeper]');
  const street = all(scene, '[data-street]');
  const { unit } = city;
  const lot = city.towers.at(-1)?.x ?? 0;
  let time = 0;
  const draw = () => {
    for (const { tower, label, words, middle, height, count, slot } of towers) {
      const now = partAt(time, slot);
      show(tower, now > 0);
      show(label, now > 0);
      if (now > 0) {
        const { up, tall, wide } = riseAt(now, Math.min(1, (150 * unit) / height));
        put(tower, middle, wide, tall, (1 - up) * height);
        if (words) {
          words.textContent = Math.round(count * easeOut(now)).toLocaleString('en');
        }
      }
    }
    const landing = partAt(time, plan.sleeper);
    show(sleeper, landing > 0);
    sleeper?.setAttribute('transform', `translate(0 ${(-fallAt(landing) * 90 * unit).toFixed(1)})`);
    const pop = partAt(time, plan.site);
    show(site, pop > 0);
    if (site && pop > 0) {
      const { up, tall } = riseAt(pop);
      put(site, lot, up * (2 - tall), up * tall, 0);
    }
    for (const item of street) {
      show(item, time > 0);
    }
  };
  const finish = () => {
    time = plan.total;
    draw();
    for (const item of [...towers.map(({ tower }) => tower), site, sleeper]) {
      item?.removeAttribute('transform');
    }
  };
  draw();
  return {
    finish,
    /** How fast the time goes in the street now. */
    lapse: () => lapseAt(time, plan.total),
    step: (seconds: number) => {
      time += seconds;
      if (time < plan.total) {
        draw();
        return false;
      }
      finish();
      return true;
    }
  };
}

/** A flag hangs down in calm air and stands out in a gust. */
function flagPath(time: number, wind: number) {
  const lift = Math.min(Math.max(wind * 1.5, 0.15), 1);
  const drop = (1 - lift) * 16;
  const reach = 14 + lift * 15;
  const wave = Math.sin(time * (4 + lift * 3)) * 4 * lift;
  const edge = (y: number, isBack: boolean) => {
    const points = [`${reach} ${y + drop - wave / 2}`, `${reach * 0.6} ${y + drop * 0.7 + wave}`];
    const middle = `${reach * 0.3} ${y + drop * 0.2 - wave}`;
    return isBack ? `C${points[1]} ${middle} 0 ${y}` : `C${middle} ${points[1]} ${points[0]}`;
  };
  return `M0 -44${edge(-44, false)}L${reach - 1} ${-27 + drop - wave / 2}${edge(-27, true)}Z`;
}

function blowOver(scene: Element, city: City): Step {
  const flags = all(scene, '[data-flag]');
  const clothes = all(scene, '[data-cloth]').map((item) => ({ item, place: item.getAttribute('transform') ?? '' }));
  const clouds = all(scene, '[data-cloud]');
  const plane = part(scene, '[data-plane]');
  const { sky, unit } = city;
  let time = 0;
  let way = 0;
  let planeAt = -Infinity;
  let planeHeight = 0;
  let nextPlane = 5;
  return (seconds, wind) => {
    time += seconds;
    way += (5 + wind * 9) * seconds;
    for (const flag of flags) {
      flag.setAttribute('d', flagPath(time, wind));
    }
    for (const [index, { item, place }] of clothes.entries()) {
      const angle = -wind * 30 + Math.sin(time * 3.1 + index * 1.7) * (2 + wind * 5);
      item.setAttribute('transform', `${place} rotate(${angle.toFixed(1)})`);
    }
    for (const [index, place] of cloudPlaces(city, way).entries()) {
      clouds[index].setAttribute('transform', place);
    }
    if (time > nextPlane) {
      planeAt = sky.left - 90 * unit;
      planeHeight = sky.low + (0.55 + Math.random() * 0.4) * (sky.high - sky.low);
      nextPlane = time + 40 + Math.random() * 30;
    }
    if (planeAt > -Infinity) {
      planeAt += 46 * unit * seconds;
      const isGone = planeAt > sky.right + 60 * unit;
      planeAt = isGone ? -Infinity : planeAt;
      const climb = (planeAt - sky.left) * 0.1;
      plane.setAttribute(
        'transform',
        isGone
          ? 'translate(-999)'
          : `translate(${planeAt.toFixed(1)} ${(-planeHeight - climb).toFixed(1)}) scale(${unit * 0.9}) rotate(-6)`
      );
    }
  };
}

/** The slowest rescue: a snail, a cable, and a robot that did not ask for help. */
function rescue(scene: Element, city: City) {
  const { site, unit } = city;
  const robot = scene.querySelector('[data-robot]');
  if (!robot) {
    return { step: () => {}, push: () => {} };
  }
  const place = (x: number, y: number, angle: number) =>
    robot.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);

  if (site.stage === 'free') {
    let up = 0;
    let speed = 0;
    return {
      step: (seconds: number) => {
        if (up > 0 || speed > 0) {
          speed -= 900 * unit * seconds;
          up = Math.max(0, up + speed * seconds);
          speed = up > 0 ? speed : 0;
          place(site.hook.x, site.hook.y - up, 0);
        }
      },
      push: () => {
        speed = 260 * unit;
      }
    };
  }

  const cables = all(scene, '[data-cable]');
  const snail = part(scene, '[data-snail]');
  const rope = new Rope(site.anchor, site.hook, LINKS);
  const foot = site.snail.y + site.snail.height;
  const strain = (pull: number) =>
    snail.setAttribute(
      'transform',
      `translate(0 ${(foot * pull * 0.035).toFixed(2)}) scale(1 ${(1 - pull * 0.035).toFixed(3)})`
    );
  const draw = () => {
    const path = ropePath(rope.nodes);
    for (const cable of cables) {
      cable.setAttribute('d', path);
    }
  };

  if (site.stage === 'stuck') {
    const taut = rope.length;
    let pull = 0.3;
    let lift = 0;
    let isLoose = false;
    rope.end.give = 0;
    return {
      step: (seconds: number, wind: number) => {
        // The snail winds the cable up. The mud lets go with a jerk, and wins it all back.
        if (isLoose) {
          lift += (13 * unit - lift) * Math.min(1, seconds * 9);
          pull -= seconds * 0.9;
          isLoose = pull > 0;
        } else {
          lift = Math.max(0, lift - seconds * 7 * unit);
          pull += lift > 0 ? 0 : seconds * 0.24;
          isLoose = pull >= 1;
        }
        const effort = isLoose ? 1 : Math.max(0, (pull - 0.45) / 0.55);
        const slack = isLoose ? 0 : (1 - Math.min(1, pull / 0.5)) * 7 * unit;
        rope.length = taut - lift + slack;
        rope.end.x = site.hook.x;
        rope.end.y = site.hook.y - lift;
        rope.step(seconds, wind * 420, { left: -Infinity, right: Infinity });
        place(rope.end.x, rope.end.y, isLoose ? 0 : Math.sin(pull * 160) * effort * 2.2);
        strain(effort);
        draw();
      },
      push: () => {
        pull = 1;
        isLoose = true;
      }
    };
  }

  const limits = { left: site.left + site.robot.width / 2 + 1, right: site.right - site.robot.width / 2 };
  let angle = 0;
  return {
    step: (seconds: number, wind: number) => {
      rope.step(seconds, wind * 230, limits);
      const above = rope.nodes[LINKS - 1];
      const lean = (-Math.atan2(rope.end.x - above.x, rope.end.y - above.y) * 180) / Math.PI;
      angle += (lean - angle) * Math.min(1, seconds * 10);
      place(rope.end.x, rope.end.y, angle);
      strain(Math.min(1, Math.abs(lean) / 14));
      draw();
    },
    push: () => rope.push({ x: 190 * Math.sqrt(unit), y: 0 })
  };
}

/** Brings the visible one of the three pictures to life. */
function start(panel: HTMLElement): () => void {
  const scene = all(panel, '[data-city]').find((item) => item.getClientRects().length > 0);
  const name = scene?.dataset.city;
  if (!scene || !isLayoutName(name)) {
    return () => {};
  }
  const contributions: Record<string, number> = Object.fromEntries(
    all(scene, '[data-year]').map(({ dataset }) => [dataset.year ?? '', Number(dataset.count)])
  );
  const city = planCity(contributions, name);
  const button = part<HTMLButtonElement>(panel, '[data-pause]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const repaint = () => paintSky(panel, scene, city);

  const wind = new Wind();
  const crew = rescue(scene, city);
  const traffic = driveTraffic(scene, city);
  const snail = walkSnail(scene, city);
  const town: Array<Step> = [lightWindows(scene, city), blowOver(scene, city)];
  const life: Array<Step> = [traffic.step, snail.step, crew.step];

  // The city builds itself once for each page. A paused or a calm one stands from the start.
  let build: ReturnType<typeof buildCity> | undefined;
  let isInView = false;
  const stand = () => {
    if (build) {
      build.finish();
      build = undefined;
      traffic.fill();
    }
    panel.dataset.build = 'done';
  };
  if (panel.dataset.build !== 'done' && !calm.matches && !panel.classList.contains('paused')) {
    build = buildCity(scene, city);
    panel.dataset.build = 'waits';
  } else {
    stand();
  }
  const arrival = new IntersectionObserver(
    (entries) => {
      isInView ||= entries.some(({ isIntersecting }) => isIntersecting);
      if (isInView) {
        arrival.disconnect();
      }
    },
    { rootMargin: BUILD_FROM }
  );
  arrival.observe(part(scene, '.road'));

  const play = () =>
    whileSeen(scene, (seconds) => {
      if (seconds <= 0) {
        return;
      }
      wind.step(seconds);
      for (const step of town) {
        step(seconds, wind.now);
      }
      if (build) {
        if (isInView) {
          if (panel.dataset.build !== 'runs') {
            panel.dataset.build = 'runs';
            traffic.clear();
            snail.restart();
          }
          traffic.gather(seconds * build.lapse());
          if (build.step(seconds)) {
            build = undefined;
            stand();
          }
        }
        return;
      }
      for (const step of life) {
        step(seconds, wind.now);
      }
    });
  let rest: (() => void) | undefined;
  const setPaused = (isPaused: boolean) => {
    rest?.();
    rest = isPaused ? undefined : play();
    if (isPaused) {
      stand();
    }
    button.setAttribute('aria-pressed', String(isPaused));
    panel.classList.toggle('paused', isPaused);
  };

  const press = (event: Event) => {
    if (originIn(event, '[data-pause]')) {
      setPaused(rest !== undefined);
    } else if (originIn(event, '[data-robot]')) {
      crew.push();
    }
  };

  const settle = () => {
    button.hidden = calm.matches;
    if (calm.matches) {
      stand();
    }
  };

  /** On a phone the walls are too narrow for the numbers, so a touch shows one. */
  const tips = all(scene, '[data-tip]');
  const showTip = (event: Event) => {
    const year = originIn(event, '[data-year]')?.dataset.year;
    for (const tip of tips) {
      tip.classList.toggle('shown', tip.dataset.tip === year);
    }
  };

  repaint();
  settle();
  setPaused(panel.classList.contains('paused'));
  panel.addEventListener('click', press);
  panel.addEventListener('pointerover', showTip);
  calm.addEventListener('change', settle);
  const clock = setInterval(repaint, MINUTE_MS / 4);
  return () => {
    rest?.();
    arrival.disconnect();
    if (panel.dataset.build === 'runs') {
      stand();
    }
    // A city that still waits is whole again when the visitor turns the device back.
    build?.finish();
    panel.removeEventListener('click', press);
    panel.removeEventListener('pointerover', showTip);
    calm.removeEventListener('change', settle);
    clearInterval(clock);
  };
}

export function installCity(): () => void {
  const layouts = [window.matchMedia('(width >= 32rem)'), window.matchMedia('(width >= 64rem)')];
  let stop: (() => void) | undefined;
  const restart = () => {
    stop?.();
    const panel = document.querySelector<HTMLElement>('[data-skyline]');
    stop = panel ? start(panel) : undefined;
  };
  document.addEventListener('astro:page-load', restart);
  for (const layout of layouts) {
    layout.addEventListener('change', restart);
  }
  return () => {
    stop?.();
    document.removeEventListener('astro:page-load', restart);
    for (const layout of layouts) {
      layout.removeEventListener('change', restart);
    }
  };
}
