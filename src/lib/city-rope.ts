export interface Point {
  x: number;
  y: number;
}

interface Node extends Point {
  oldX: number;
  oldY: number;
  /** 0 is a wall, 1 is a piece of cable. The heavy end has a small part of that. */
  give: number;
}

const GRAVITY = 900;
const ROUNDS = 24;
const SLOT_S = 1 / 120;

/** A cable with a weight at its end: points that keep their speed (Verlet), and links that keep their length. */
export class Rope {
  readonly nodes: Array<Node>;
  /** The weight, as the last point of the cable. */
  readonly end: Node;
  private rest: number;
  private spare = 0;

  constructor(from: Point, to: Point, links: number, weight = 24) {
    this.nodes = Array.from({ length: links + 1 }, (_, index) => {
      const x = from.x + ((to.x - from.x) * index) / links;
      const y = from.y + ((to.y - from.y) * index) / links;
      return { x, y, oldX: x, oldY: y, give: index === links ? 1 / weight : 1 };
    });
    this.nodes[0].give = 0;
    this.end = this.nodes[links];
    this.rest = Math.hypot(to.x - from.x, to.y - from.y) / links;
  }

  get length() {
    return this.rest * (this.nodes.length - 1);
  }

  set length(value: number) {
    this.rest = value / (this.nodes.length - 1);
  }

  /** `limits` holds the weight between two walls. It bounces off them. */
  step(seconds: number, wind: number, limits: { left: number; right: number }) {
    this.spare += seconds;
    while (this.spare >= SLOT_S) {
      this.spare -= SLOT_S;
      this.move(wind, limits);
    }
  }

  push(speed: Point) {
    this.end.oldX -= speed.x * SLOT_S;
    this.end.oldY -= speed.y * SLOT_S;
  }

  private move(wind: number, limits: { left: number; right: number }) {
    for (const node of this.nodes) {
      if (node.give === 0) {
        continue;
      }
      const speedX = (node.x - node.oldX) * 0.9985;
      const speedY = (node.y - node.oldY) * 0.9985;
      node.oldX = node.x;
      node.oldY = node.y;
      node.x += speedX + wind * SLOT_S ** 2;
      node.y += speedY + GRAVITY * SLOT_S ** 2;
    }
    for (let round = 0; round < ROUNDS; round += 1) {
      this.tighten();
    }
    const { end } = this;
    if (end.x < limits.left || end.x > limits.right) {
      const speed = end.x - end.oldX;
      end.x = Math.min(Math.max(end.x, limits.left), limits.right);
      end.oldX = end.x + speed * 0.45;
    }
  }

  private tighten() {
    for (let index = 1; index < this.nodes.length; index += 1) {
      const above = this.nodes[index - 1];
      const below = this.nodes[index];
      const x = below.x - above.x;
      const y = below.y - above.y;
      const distance = Math.hypot(x, y) || 1e-6;
      // A cable pulls. It does not push.
      if (distance <= this.rest) {
        continue;
      }
      const share = (distance - this.rest) / distance / (above.give + below.give);
      above.x += x * share * above.give;
      above.y += y * share * above.give;
      below.x -= x * share * below.give;
      below.y -= y * share * below.give;
    }
  }
}

/** A smooth line: the middles of the links lie on it, and the points between them bend it. */
export function ropePath(nodes: ReadonlyArray<Point>) {
  const at = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const bends = nodes.slice(1, -1).map((node, index) => {
    const next = nodes[index + 2];
    return `Q${at(node)} ${at({ x: (node.x + next.x) / 2, y: (node.y + next.y) / 2 })}`;
  });
  return `M${at(nodes[0])}${bends.join('')}L${at(nodes.at(-1) ?? nodes[0])}`;
}

/** A wind that changes slowly around a light breeze, with a gust now and then. About -1 to 1.5. */
export class Wind {
  now = 0.25;
  private gust = 0;

  constructor(private readonly random: () => number = Math.random) {}

  step(seconds: number) {
    if (this.random() < seconds / 7) {
      this.gust = 0.5 + this.random() * 0.8;
    }
    this.gust *= Math.exp(-seconds / 1.4);
    const noise = (this.random() - 0.5) * Math.sqrt(seconds) * 1.6;
    this.now += (0.25 + this.gust - this.now) * Math.min(1, seconds * 1.8) + noise * 0.5;
  }
}
