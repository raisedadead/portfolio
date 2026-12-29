import { whileSeen } from './live';

/** The height of one digit on a drum, in units of the drawing. */
export const DRUM_HEIGHT = 112;

const WAIT_S = 0.6;
const ROLL_S = 0.7;
/** The hero needs this time to bring the stamp down. The number moves on when it hits. */
const STAMP_S = 0.28;
const REST = 0.002;
/** Radians per second squared for each radian, and the brake of the air and the rusty chains. */
const PULL = 24;
const DRAG = 2.4;

export interface Drum {
  digit: number;
  /** How far the drum is on its way to the next digit, from 0 to 1. */
  turn: number;
}

/** The place of each drum of a mechanical counter. A drum moves only while the one to its right goes from 9 to 0. */
export function drumsAt(value: number, count: number): Array<Drum> {
  const whole = Math.floor(value);
  const turn = value - whole;
  const digits = String(whole).padStart(count, '0').split('').map(Number);
  return digits.map((digit, place) => ({
    digit,
    turn: digits.slice(place + 1).every((right) => right === 9) ? turn : 0
  }));
}

export interface Swing {
  angle: number;
  speed: number;
}

/** One step of a damped pendulum. */
export function swing({ angle, speed }: Swing, seconds: number): Swing {
  const next = (speed - PULL * Math.sin(angle) * seconds) * Math.exp(-DRAG * seconds);
  return { angle: angle + next * seconds, speed: next };
}

/** Rolls the sign from the number before to the present one, and lets it swing until it rests. */
function serveNext(sign: SVGElement, board: SVGElement): () => void {
  const number = Number(sign.dataset.number);
  const chains = [...sign.querySelectorAll<SVGElement>('[data-chain]')];
  const strips = [...sign.querySelectorAll<SVGElement>('[data-drum]')];
  const length = Number(board.dataset.board);
  const picture = sign.closest('[data-live-art]');

  const show = (value: number) => {
    drumsAt(value, strips.length).forEach(({ digit, turn }, place) => {
      const strip = strips[place];
      const [now, next] = strip.children;
      now.textContent = String(digit);
      next.textContent = String((digit + 1) % 10);
      strip.setAttribute('transform', `translate(0 ${(-turn * DRUM_HEIGHT).toFixed(2)})`);
    });
  };
  const hang = (angle: number) => {
    const degrees = ((-angle * 180) / Math.PI).toFixed(3);
    for (const chain of chains) {
      chain.setAttribute('transform', `rotate(${degrees} ${chain.dataset.chain})`);
    }
    // Two equal chains keep the board level.
    const x = Math.sin(angle) * length;
    const y = (Math.cos(angle) - 1) * length;
    board.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  };

  let time = 0;
  let state: Swing = { angle: 0, speed: 0 };
  let isServed = false;
  show(number - 1);
  const stop = whileSeen(sign, (seconds) => {
    time += seconds;
    if (time > WAIT_S - STAMP_S) {
      picture?.classList.add('stamping');
    }
    if (time < WAIT_S) {
      return;
    }
    const progress = Math.min((time - WAIT_S) / ROLL_S, 1);
    if (!isServed) {
      show(number - 1 + progress * progress * (3 - 2 * progress));
      if (progress === 1) {
        // The drum hits its stop and pushes the board.
        isServed = true;
        state = { angle: 0, speed: 0.75 };
      }
      return;
    }
    state = swing(state, seconds);
    if (Math.abs(state.angle) < REST && Math.abs(state.speed) < REST * 5) {
      hang(0);
      stop();
      return;
    }
    hang(state.angle);
  });
  return () => {
    stop();
    picture?.classList.remove('stamping');
    show(number);
    hang(0);
  };
}

export function installCounterSign(): void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let stop: (() => void) | undefined;
  const rest = () => {
    stop?.();
    stop = undefined;
  };
  document.addEventListener('astro:before-swap', rest);
  calm.addEventListener('change', rest);
  document.addEventListener('astro:page-load', () => {
    const sign = document.querySelector<SVGElement>('[data-counter-sign]');
    const board = sign?.querySelector<SVGElement>('[data-board]');
    if (sign && board && !calm.matches) {
      stop = serveNext(sign, board);
    }
  });
}
