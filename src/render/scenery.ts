import { W, H, CFG } from '../core/config';
import { Rng } from '../core/rng';
import type { Path } from '../core/path';
import type { LevelDef } from '../core/level';
import { ZONES } from '../levels';
import { canvas } from './sprites';

/** Kulisy se kreslí ve větším rozlišení, aby na velkém monitoru nebyly rozmazané. */
const RES = 1.5;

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

function sandPatch(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number, r: number, color: string): void {
  const k = [0, 1, 2, 3, 4, 5, 6].map(() => 0.75 + rng.next() * 0.4);
  for (const [scale, alpha] of [[1.25, 0.14], [1, 0.3], [0.7, 0.25]]) {
    g.fillStyle = color;
    g.globalAlpha = alpha;
    g.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const j = (i / 4) % 7;
      const d = r * scale * (k[Math.floor(j)] * (1 - (j % 1)) + k[(Math.floor(j) + 1) % 7] * (j % 1));
      g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.68);
    }
    g.fill();
  }
  g.globalAlpha = 1;
}

function starfish(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number, color: string): void {
  const turn = rng.next() * 6;
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineJoin = 'round';
  g.lineWidth = 7;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn + (i * Math.PI) / 5;
    const d = i % 2 ? 6 : 17;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.stroke();
  g.fill();
}

function shell(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(rng.next() * 6);
  g.fillStyle = '#f7e3d6';
  g.beginPath();
  g.moveTo(0, 12);
  g.arc(0, 2, 18, Math.PI * 1.05, Math.PI * 1.95);
  g.closePath();
  g.fill();
  g.strokeStyle = '#c99a8a';
  g.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(0, 12);
    g.lineTo(i * 5, -13 + Math.abs(i) * 2);
    g.stroke();
  }
  g.restore();
}

function rocks(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number): void {
  for (let i = 0; i < 3; i++) {
    const rx = x + (i - 1) * 16;
    const ry = y + rng.next() * 8;
    const r = 8 + rng.next() * 9;
    const grad = g.createRadialGradient(rx - r / 3, ry - r / 3, 1, rx, ry, r);
    grad.addColorStop(0, '#dcd8c8');
    grad.addColorStop(1, '#6f6c62');
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(rx, ry, r, r * 0.75, 0, 0, Math.PI * 2);
    g.fill();
  }
}

/** Statické pozadí levelu: voda, písek, korály a koryto dráhy. */
export function makeBackground(level: LevelDef, paths: Path[]): HTMLCanvasElement {
  const zone = ZONES[level.zone];
  const rng = new Rng([...level.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const [c, g] = canvas(W * RES, H * RES);
  g.scale(RES, RES);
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

  const { type, at } = level.shooter;
  const clear = (x: number, y: number, d: number) =>
    paths.every((p) => p.samples.every(([px, py], i) => i % 4 || Math.hypot(px - x, py - y) > d)) &&
    at.every(([px, py]) => Math.hypot(px - x, py - y) > d + 50) &&
    !(type === 'slideX' && Math.abs(y - at[0][1]) < d + 55) &&
    !(type === 'slideY' && Math.abs(x - at[0][0]) < d + 55);

  for (let i = 0, placed = 0; i < 600 && placed < 26; i++) {
    const x = rng.next() * W;
    const y = 60 + rng.next() * (H - 70);
    const r = 24 + rng.next() * 40;
    if (!clear(x, y, r + 16)) continue;
    placed++;
    sandPatch(g, rng, x, y, r, zone.sand);
    const kind = placed % 6;
    if (kind === 1) starfish(g, rng, x, y, rng.pick(zone.coral));
    else if (kind === 3) shell(g, rng, x, y);
    else if (kind === 5) rocks(g, rng, x, y);
    else coral(g, rng, x, y, rng.pick(zone.coral), 8 + rng.next() * 8);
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
  const [c, g] = canvas(W * RES, H * RES);
  g.scale(RES, RES);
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
