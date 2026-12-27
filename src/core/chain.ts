import { CFG } from './config';

export type Power = 'slow' | 'reverse' | 'aim' | 'bomb' | 'lightning' | 'laser' | 'triple' | 'cannon' | 'multi';

/** Barva -1 je kamenná perla: nikdy netvoří trojici. */
export const STONE = -1;

export interface Ball {
  id: number;
  color: number;
  /** Vzdálenost po dráze. */
  s: number;
  /** 0..1, právě vložená perla postupně roztlačí sousedy. */
  w: number;
  power?: Power;
  powerT: number;
  pullV: number;
}

export interface Merge {
  frontId: number;
  pulled: boolean;
}

let nextId = 1;
export function makeBall(color: number, s: number, w = 1): Ball {
  return { id: nextId++, color, s, w, powerT: 0, pullV: 0 };
}

const D = CFG.ballD;
const spacing = (a: Ball, b: Ball) => (D * (a.w + b.w)) / 2;

/** Řetěz perel. Index 0 je nejblíž propasti. */
export class Chain {
  balls: Ball[] = [];
  /** Zbývající délka odskoku po kombu. */
  knock = 0;

  touching(i: number): boolean {
    const a = this.balls[i];
    const b = this.balls[i + 1];
    return !!a && !!b && a.s - b.s <= spacing(a, b) + 0.5;
  }

  /** Souvislé úseky jako [první, poslední] index, od propasti dozadu. */
  segments(): [number, number][] {
    const out: [number, number][] = [];
    let start = 0;
    for (let i = 0; i < this.balls.length; i++) {
      if (!this.touching(i)) {
        out.push([start, i]);
        start = i + 1;
      }
    }
    return out;
  }

  /** Zda se úsek končící na indexu `end` vrací zpět k úseku za sebou. */
  private attracts(end: number): boolean {
    const a = this.balls[end];
    const b = this.balls[end + 1];
    return !!b && a.color === b.color && a.color !== STONE;
  }

  update(dt: number, speed: number, reverse: boolean): Merge[] {
    const balls = this.balls;
    if (!balls.length) return [];
    for (const b of balls) if (b.w < 1) b.w = Math.min(1, b.w + dt / CFG.growTime);

    const segs = this.segments();
    const gaps = segs.slice(0, -1).map(([, end]) => ({
      front: balls[end],
      back: balls[end + 1],
      pulled: this.attracts(end),
    }));

    for (let k = segs.length - 1; k >= 0; k--) {
      const [a, z] = segs[k];
      const rear = k === segs.length - 1;
      let dx = 0;
      if (reverse) dx = -CFG.reverseSpeed * dt;
      else if (rear) {
        if (this.knock > 0) {
          const step = Math.min(this.knock, CFG.knockSpeed * dt);
          this.knock -= step;
          dx = -step;
        } else dx = speed * dt;
      }
      if (!rear && this.attracts(z)) {
        const v = Math.min(CFG.pullMax, balls[z].pullV + CFG.pullAccel * dt);
        const gap = balls[z].s - balls[z + 1].s - spacing(balls[z], balls[z + 1]);
        balls[z].pullV = v;
        dx = -Math.min(v * dt, Math.max(0, gap));
      } else balls[z].pullV = 0;
      if (dx) for (let i = a; i <= z; i++) balls[i].s += dx;
    }

    for (let i = balls.length - 2; i >= 0; i--) {
      const need = balls[i + 1].s + spacing(balls[i], balls[i + 1]);
      if (balls[i].s < need) balls[i].s = need;
    }

    const merges: Merge[] = [];
    for (const g of gaps) {
      const i = balls.indexOf(g.front);
      if (i >= 0 && balls[i + 1] === g.back && this.touching(i)) {
        g.front.pullV = 0;
        merges.push({ frontId: g.front.id, pulled: g.pulled });
      }
    }
    return merges;
  }

  /** Vloží perlu před (`ahead`) nebo za perlu na indexu `hit`. */
  insert(hit: number, ahead: boolean, color: number): Ball {
    const h = this.balls[hit];
    const ball = makeBall(color, h.s + (ahead ? D / 2 : -D / 2), 0);
    this.balls.splice(ahead ? hit : hit + 1, 0, ball);
    return ball;
  }

  /** Rozsah stejnobarevných dotýkajících se perel kolem indexu. */
  run(i: number): [number, number] {
    const c = this.balls[i].color;
    let a = i;
    let z = i;
    if (c === STONE) return [a, z];
    while (a > 0 && this.balls[a - 1].color === c && this.touching(a - 1)) a--;
    while (z < this.balls.length - 1 && this.balls[z + 1].color === c && this.touching(z)) z++;
    return [a, z];
  }
}
