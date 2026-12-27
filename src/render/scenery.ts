import { W, H, CFG } from '../core/config';
import { Rng } from '../core/rng';
import type { Path } from '../core/path';
import type { LevelDef } from '../core/level';
import { ZONES } from '../levels';
import { canvas } from './sprites';

function trace(g: CanvasRenderingContext2D, path: Path, from = 0, to = path.length): void {
  g.beginPath();
  for (let s = from; s <= to; s += 8) {
    const p = path.posAt(s);
    g.lineTo(p.x, p.y);
  }
  g.stroke();
}

function coral(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number, color: string, size: number): void {
  g.strokeStyle = color;
  g.lineCap = 'round';
  const branch = (bx: number, by: number, a: number, len: number, depth: number) => {
    const ex = bx + Math.cos(a) * len;
    const ey = by + Math.sin(a) * len;
    g.lineWidth = depth * 2.6;
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(ex, ey);
    g.stroke();
    if (depth > 1) {
      branch(ex, ey, a - 0.4 - rng.next() * 0.4, len * 0.75, depth - 1);
      branch(ex, ey, a + 0.4 + rng.next() * 0.4, len * 0.75, depth - 1);
    }
  };
  for (let i = 0; i < 3; i++) branch(x, y, -Math.PI / 2 + (i - 1) * 0.8, size, 3);
}

/** Statické pozadí levelu: voda, písek, korály a koryto dráhy. */
export function makeBackground(level: LevelDef, paths: Path[]): HTMLCanvasElement {
  const zone = ZONES[level.zone];
  const rng = new Rng([...level.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const [c, g] = canvas(W, H);
  const water = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 760);
  water.addColorStop(0, zone.water[0]);
  water.addColorStop(1, zone.water[1]);
  g.fillStyle = water;
  g.fillRect(0, 0, W, H);

  g.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(255,255,255,${0.03 + rng.next() * 0.06})`;
    g.beginPath();
    const x = rng.next() * W;
    const y = rng.next() * H;
    g.ellipse(x, y, 20 + rng.next() * 60, 8 + rng.next() * 20, rng.next() * 3, 0, Math.PI * (0.6 + rng.next()));
    g.stroke();
  }

  const clear = (x: number, y: number, d: number) =>
    paths.every((p) => p.samples.every(([px, py], i) => i % 4 || Math.hypot(px - x, py - y) > d)) &&
    level.shooter.at.every(([px, py]) => Math.hypot(px - x, py - y) > d + 50);

  for (let i = 0, placed = 0; i < 600 && placed < 26; i++) {
    const x = rng.next() * W;
    const y = 60 + rng.next() * (H - 70);
    const r = 24 + rng.next() * 40;
    if (!clear(x, y, r + 16)) continue;
    placed++;
    g.fillStyle = zone.sand;
    g.globalAlpha = 0.55;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.62, rng.next() * 3, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    if (placed % 3 === 0) {
      // zbytek bílého sloupu
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(x - 14, y - 6, 34, 16);
      g.fillStyle = '#e9e4d4';
      g.fillRect(x - 17, y - 14, 34, 16);
      g.fillStyle = '#c8c1ac';
      for (let k = -12; k <= 8; k += 10) g.fillRect(x + k, y - 14, 4, 16);
    } else coral(g, rng, x, y, rng.pick(zone.coral), 8 + rng.next() * 8);
  }

  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const p of paths) {
    const stroke = (w: number, style: string, dy = 0) => {
      g.save();
      g.translate(0, dy);
      g.lineWidth = w;
      g.strokeStyle = style;
      trace(g, p);
      g.restore();
    };
    stroke(CFG.ballD + 18, 'rgba(0,25,40,.35)', 5);
    stroke(CFG.ballD + 14, zone.sand);
    stroke(CFG.ballD + 4, 'rgba(60,40,20,.45)');
    stroke(CFG.ballD - 8, 'rgba(60,40,20,.2)');
  }
  return c;
}

/** Kamenné klenby tunelů; kreslí se nad perlami. */
export function makeTunnels(paths: Path[]): HTMLCanvasElement {
  const [c, g] = canvas(W, H);
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  for (const p of paths) {
    for (const [a, b] of p.tunnels) {
      for (const [w, style] of [[64, 'rgba(0,20,30,.4)'], [56, '#d9d2bd'], [40, '#bdb49b']] as const) {
        g.lineWidth = w;
        g.strokeStyle = style;
        trace(g, p, a, b);
      }
      g.strokeStyle = '#8f8770';
      g.lineWidth = 2;
      for (let s = a; s <= b; s += 22) {
        const q = p.posAt(s);
        g.beginPath();
        g.moveTo(q.x - q.ty * 28, q.y + q.tx * 28);
        g.lineTo(q.x + q.ty * 28, q.y - q.tx * 28);
        g.stroke();
      }
    }
  }
  return c;
}
