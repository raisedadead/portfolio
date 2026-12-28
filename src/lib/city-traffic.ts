/** Lengths and speeds are in units: a car is 58 long. */
const KINDS = {
  auto: { length: 42, speed: 88 },
  car: { length: 60, speed: 104 },
  bus: { length: 112, speed: 78 },
  lorry: { length: 236, speed: 66 },
  scooter: { length: 34, speed: 100 }
};

export type VehicleKind = keyof typeof KINDS;

export interface Vehicle {
  id: number;
  kind: VehicleKind;
  /** The front bumper, measured from the start of the road. */
  at: number;
  speed: number;
}

/** What a driver has in front: the end of another vehicle, and how fast it goes. */
interface Obstacle {
  rear: number;
  speed: number;
}

const MIX: Array<VehicleKind> = ['auto', 'car', 'auto', 'car', 'bus', 'auto', 'car'];
const PUSH = 62;
const BRAKE = 95;
const HEADWAY_S = 0.75;
const JAM_GAP = 5;
const GREEN_S = 11;
const AMBER_S = 1.6;
const RED_S = 7;
/** Less than this is busy traffic and no jam. */
const JAM_FROM = 0.25;
const CRAWL = 34;
/** The queue ahead leaves room for the longest vehicle to get out of the picture. */
const QUEUE_REACH = KINDS.lorry.length + 40;
const SCOOTER_SHARE = 0.25;
const LORRY_AFTER = 17;
/** So many vehicles want to come in for each minute while a jam builds up. */
const RUSH = 240;

export type Light = 'green' | 'amber' | 'red';

export const lengthOf = ({ kind }: Pick<Vehicle, 'kind'>) => KINDS[kind].length;

export const isScooter = ({ kind }: Pick<Vehicle, 'kind'>) => kind === 'scooter';

/**
 * One lane with the intelligent driver model: each driver speeds up to the usual speed of the vehicle and brakes for the
 * gap in front. The traffic light is a wall that comes and goes. In a jam, the queue of the next junction reaches back
 * to the end of this road and moves a few metres at a time, so the waves of stop and go run back through the street.
 * Scooters have their own narrow path beside the queue.
 */
export class Road {
  vehicles: Array<Vehicle> = [];
  light: Light = 'green';
  /** The usual speed of the queue over the last seconds. The sign over the road reads it. */
  pace = 0;
  private clock = 0;
  private wait = 0;
  private scooterWait = 1;
  private sinceLorry = LORRY_AFTER - 3;
  private queue: Obstacle | undefined;
  private queueWait = 0;

  constructor(
    private readonly length: number,
    private readonly stopLine: number,
    /** The most vehicles in the lane, and the most scooters beside it. Scooters have the numbers after the others. */
    readonly room: number,
    private readonly random: () => number = Math.random,
    readonly scooters = 4
  ) {}

  /** Puts traffic on an empty road, as if it had been there all the time. */
  fill(perMinute: number, jam = 0) {
    const isJam = jam > JAM_FROM;
    const count = isJam ? this.room : Math.min(this.room, Math.round((perMinute / 60) * (this.length / 90)));
    const space = this.length / Math.max(count, 1);
    let at = this.length - (isJam ? 10 : space) * this.random();
    for (let id = 0; id < count && at > 0; id += 1) {
      const kind = this.nextKind(perMinute);
      this.vehicles.push({ id, kind, at, speed: isJam ? 0 : KINDS[kind].speed * 0.5 });
      const gap = JAM_GAP + 1 + this.random() * 6;
      at -= isJam ? KINDS[kind].length + gap : Math.max(space, KINDS[kind].length + 30);
    }
    const riders = Math.min(this.scooters, Math.round(perMinute / 20));
    for (let index = 0; index < riders; index += 1) {
      const place = (index + 0.2 + this.random() * 0.6) / riders;
      this.vehicles.push({ id: this.room + index, kind: 'scooter', at: this.length * (1 - place), speed: 40 });
    }
    this.pace = isJam ? CRAWL * (1 - 0.75 * jam) : 80;
  }

  /** Sends all vehicles away. New ones come in one after the other. */
  clear() {
    this.vehicles = [];
    this.wait = 0;
    this.scooterWait = 1;
  }

  /** Lets an empty street fill up: the light stays green, and in a jam one vehicle follows the other. */
  gather(seconds: number, perMinute: number, jam = 0) {
    const { pace } = this;
    this.clock = 0;
    this.step(seconds, jam > JAM_FROM ? RUSH : perMinute, jam);
    this.pace = pace;
  }

  step(seconds: number, perMinute: number, jam = 0) {
    this.clock = (this.clock + seconds) % (GREEN_S + AMBER_S + RED_S);
    this.light = this.lightNow();
    this.moveQueue(seconds, jam);
    let front = this.queue;
    let rider: Obstacle | undefined;
    for (const vehicle of this.vehicles) {
      const usual = KINDS[vehicle.kind].speed;
      if (isScooter(vehicle)) {
        this.drive(vehicle, usual * (1 - 0.5 * jam), rider, seconds);
        rider = { rear: vehicle.at - lengthOf(vehicle), speed: vehicle.speed };
      } else {
        this.drive(vehicle, usual, front, seconds);
        front = { rear: vehicle.at - lengthOf(vehicle), speed: vehicle.speed };
      }
    }
    this.leave(jam);
    const lane = this.vehicles.filter((vehicle) => !isScooter(vehicle));
    const speed = lane.length > 0 ? lane.reduce((sum, vehicle) => sum + vehicle.speed, 0) / lane.length : 80;
    this.pace += (speed - this.pace) * Math.min(1, seconds / 12);

    this.wait -= seconds;
    if (this.wait <= 0 && this.enter(lane, perMinute)) {
      this.wait = this.pause(perMinute * (1 - SCOOTER_SHARE));
    }
    this.scooterWait -= seconds;
    if (this.scooterWait <= 0 && this.enter(this.vehicles.filter(isScooter), perMinute, true)) {
      this.scooterWait = this.pause(perMinute * SCOOTER_SHARE);
    }
  }

  private pause(perMinute: number) {
    return -Math.log(1 - this.random()) * (60 / perMinute);
  }

  private lightNow(): Light {
    if (this.clock < GREEN_S) {
      return 'green';
    }
    return this.clock < GREEN_S + AMBER_S ? 'amber' : 'red';
  }

  /** The queue ahead moves up by some metres, and stands again. The worse the jam, the longer it stands. */
  private moveQueue(seconds: number, jam: number) {
    if (jam <= JAM_FROM) {
      this.queue = undefined;
      return;
    }
    this.queue ??= { rear: this.length + JAM_GAP, speed: 0 };
    this.queueWait -= seconds;
    if (this.queueWait <= 0) {
      const isStanding = this.queue.speed > 0;
      this.queue.speed = isStanding ? 0 : CRAWL;
      this.queueWait = isStanding ? (1 + this.random() * 4) * jam ** 2 : 1 + this.random() * 1.6;
    }
    this.queue.rear = Math.min(this.queue.rear + this.queue.speed * seconds, this.length + QUEUE_REACH);
  }

  /** Who leaves the picture becomes the end of the queue ahead. */
  private leave(jam: number) {
    this.vehicles = this.vehicles.filter((vehicle) => {
      const rear = vehicle.at - lengthOf(vehicle);
      if (rear < this.length) {
        return true;
      }
      if (jam > JAM_FROM && !isScooter(vehicle) && this.queue) {
        this.queue.rear = rear;
      }
      return false;
    });
  }

  private nextKind(perMinute: number): VehicleKind {
    this.sinceLorry += 1;
    // The heavy one drives by day, and never twice at a time.
    if (this.sinceLorry > LORRY_AFTER && perMinute > 20) {
      this.sinceLorry = 0;
      return 'lorry';
    }
    return MIX[Math.floor(this.random() * MIX.length)];
  }

  private drive(vehicle: Vehicle, usual: number, front: Obstacle | undefined, seconds: number) {
    let pull = 1 - (vehicle.speed / usual) ** 4;
    let limit = Infinity;
    if (front) {
      limit = front.rear - vehicle.at;
      pull -= this.brakeFor(vehicle.speed, vehicle.speed - front.speed, limit);
    }
    const toLine = this.stopLine - vehicle.at;
    const canStop = toLine > 0 && vehicle.speed ** 2 / (2 * BRAKE) < toLine + JAM_GAP;
    if (this.light !== 'green' && canStop) {
      pull = Math.min(pull, 1 - (vehicle.speed / usual) ** 4 - this.brakeFor(vehicle.speed, vehicle.speed, toLine));
      limit = Math.min(limit, toLine + 1);
    }
    vehicle.speed = Math.max(0, vehicle.speed + PUSH * Math.max(pull, -4) * seconds);
    const move = Math.min(vehicle.speed * seconds, Math.max(0, limit - 1));
    vehicle.speed = Math.min(vehicle.speed, move / seconds);
    vehicle.at += move;
  }

  private brakeFor(speed: number, closing: number, gap: number) {
    const wanted = JAM_GAP + Math.max(0, speed * HEADWAY_S + (speed * closing) / (2 * Math.sqrt(PUSH * BRAKE)));
    return (wanted / Math.max(gap, 1)) ** 2;
  }

  private enter(lane: Array<Vehicle>, perMinute: number, isRider = false) {
    const last = lane.at(-1);
    const [first, room] = isRider ? [this.room, this.scooters] : [0, this.room];
    if (lane.length >= room || (last && last.at - lengthOf(last) < JAM_GAP * 2)) {
      return false;
    }
    const kind = isRider ? 'scooter' : this.nextKind(perMinute);
    const used = new Set(lane.map(({ id }) => id));
    let id = first;
    while (used.has(id)) {
      id += 1;
    }
    this.vehicles.push({ id, kind, at: 0, speed: Math.min(KINDS[kind].speed, last?.speed ?? Infinity) });
    return true;
  }
}

/** Minutes for the two kilometres to Silk Board. A crawl also has to wait at each junction, so it costs far more. */
export function minutesAt(pace: number) {
  const minutes = Math.min(240 / Math.max(pace, 1) + 6000 / Math.max(pace, 1) ** 2, 150);
  return minutes < 10 ? Math.max(3, Math.round(minutes)) : Math.round(minutes / 5) * 5;
}

export function waitText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ');
}
