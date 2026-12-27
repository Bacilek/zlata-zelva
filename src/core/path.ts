export type Pt = [number, number];

export interface PathDef {
  points: Pt[];
  /** Úseky skryté v tunelu jako podíly délky. */
  tunnels?: [number, number][];
}

const RES = 4;

/** Hladká dráha (Catmull-Rom) převzorkovaná po rovnoměrných krocích. */
export class Path {
  readonly samples: Pt[] = [];
  readonly length: number;
  readonly tunnels: [number, number][];

  constructor(def: PathDef) {
    const p = def.points;
    const dense: Pt[] = [];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] ?? p[i];
      const p1 = p[i];
      const p2 = p[i + 1];
      const p3 = p[i + 2] ?? p2;
      const n = Math.max(8, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const f = (a: number, b: number, c: number, d: number) =>
          0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
        dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    dense.push(p[p.length - 1]);

    this.samples.push(dense[0]);
    let carry = 0;
    for (let i = 1; i < dense.length; i++) {
      let [ax, ay] = dense[i - 1];
      const [bx, by] = dense[i];
      let d = Math.hypot(bx - ax, by - ay);
      while (carry + d >= RES) {
        const r = (RES - carry) / d;
        ax += (bx - ax) * r;
        ay += (by - ay) * r;
        this.samples.push([ax, ay]);
        d = Math.hypot(bx - ax, by - ay);
        carry = 0;
      }
      carry += d;
    }
    this.length = (this.samples.length - 1) * RES;
    this.tunnels = (def.tunnels ?? []).map(([a, b]) => [a * this.length, b * this.length]);
  }

  posAt(s: number): { x: number; y: number; tx: number; ty: number } {
    const last = this.samples.length - 1;
    const i = Math.max(0, Math.min(last - 1, Math.floor(s / RES)));
    const [ax, ay] = this.samples[i];
    const [bx, by] = this.samples[i + 1];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const tx = (bx - ax) / d;
    const ty = (by - ay) / d;
    const off = Math.min(s, this.length) - i * RES;
    return { x: ax + tx * off, y: ay + ty * off, tx, ty };
  }

  inTunnel(s: number): boolean {
    return this.tunnels.some(([a, b]) => s >= a && s <= b);
  }
}
