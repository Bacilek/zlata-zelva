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

function leafShape(g: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, color: string): void {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  g.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(0,30,0,.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(2, 0);
  g.lineTo(len * 0.85, 0);
  g.stroke();
  g.restore();
}

function bush(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number, size: number, leaf: string[], n: number): void {
  g.fillStyle = 'rgba(0,0,0,.22)';
  g.beginPath();
  g.ellipse(x + 6, y + 9, size * 0.8, size * 0.55, 0, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < n; i++) leafShape(g, x, y, (i / n) * Math.PI * 2 + rng.next() * 0.5, size * (0.6 + rng.next() * 0.5), rng.pick(leaf));
}

function flower(g: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  g.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 7, 5, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#5a3a08';
  g.beginPath();
  g.arc(x, y, 4, 0, Math.PI * 2);
  g.fill();
}

/** Vytesaný kvádr se stupňovitým ornamentem. */
function carvedBlock(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number, s: number, stone: string): void {
  g.save();
  g.translate(x, y);
  g.rotate((rng.next() - 0.5) * 0.7);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(-s + 7, -s + 9, s * 2, s * 2);
  g.fillStyle = stone;
  g.fillRect(-s, -s, s * 2, s * 2);
  g.fillStyle = 'rgba(255,255,255,.25)';
  g.fillRect(-s, -s, s * 2, 4);
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.fillRect(-s, s - 5, s * 2, 5);
  g.strokeStyle = 'rgba(60,40,10,.55)';
  g.lineWidth = 2.5;
  for (const k of [0.72, 0.44, 0.18]) g.strokeRect(-s * k, -s * k, s * k * 2, s * k * 2);
  g.restore();
}

/** Zbytek sloupu shora. */
function column(g: CanvasRenderingContext2D, x: number, y: number, r: number, stone: string): void {
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.arc(x + 8, y + 10, r, 0, Math.PI * 2);
  g.fill();
  for (const [k, shade] of [[1, 0.25], [0.8, 0], [0.45, 0.18]]) {
    g.fillStyle = stone;
    g.beginPath();
    g.arc(x, y, r * k, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = `rgba(40,25,0,${shade})`;
    g.fill();
  }
  g.strokeStyle = 'rgba(60,40,10,.45)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.stroke();
}

function gold(g: CanvasRenderingContext2D, rng: Rng, x: number, y: number): void {
  for (let i = 0; i < 9; i++) {
    const cx = x + (rng.next() - 0.5) * 34;
    const cy = y + (rng.next() - 0.5) * 22;
    g.fillStyle = '#8a5f0c';
    g.beginPath();
    g.ellipse(cx, cy + 2, 8, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f2c43d';
    g.beginPath();
    g.ellipse(cx, cy, 8, 6, 0, 0, Math.PI * 2);
    g.fill();
  }
}

/** Statické pozadí levelu: dlažba chrámu, džungle a vytesané koryto dráhy. */
export function makeBackground(level: LevelDef, paths: Path[]): HTMLCanvasElement {
  const zone = ZONES[level.zone];
  const rng = new Rng([...level.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const [c, g] = canvas(W * RES, H * RES);
  g.scale(RES, RES);
  const ground = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 760);
  ground.addColorStop(0, zone.ground[0]);
  ground.addColorStop(1, zone.ground[1]);
  g.fillStyle = ground;
  g.fillRect(0, 0, W, H);

  // kamenná dlažba
  for (let row = 0, y = 0; y < H; row++, y += 72) {
    for (let x = -(row % 2) * 50; x < W; ) {
      const w = 80 + rng.next() * 60;
      g.fillStyle = rng.next() < 0.5 ? `rgba(255,240,200,${rng.next() * 0.09})` : `rgba(0,0,0,${rng.next() * 0.1})`;
      g.fillRect(x + 2, y + 2, w - 4, 68);
      g.strokeStyle = 'rgba(0,0,0,.22)';
      g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, w - 4, 68);
      x += w;
    }
  }
  // mech
  for (let i = 0; i < 70; i++) {
    const x = rng.next() * W;
    const y = rng.next() * H;
    g.fillStyle = rng.pick(zone.leaf);
    g.globalAlpha = 0.13;
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.arc(x + (rng.next() - 0.5) * 70, y + (rng.next() - 0.5) * 40, 6 + rng.next() * 16, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // koruny stromů kolem okrajů
  for (let x = 0; x <= W; x += 62) {
    bush(g, rng, x + rng.next() * 30, H + 8, 58, zone.leaf, 9);
    bush(g, rng, x + rng.next() * 30, 34, 44, zone.leaf, 8);
  }
  for (let y = 60; y < H; y += 62) {
    bush(g, rng, -6, y + rng.next() * 30, 50, zone.leaf, 9);
    bush(g, rng, W + 6, y + rng.next() * 30, 50, zone.leaf, 9);
  }

  const { type, at } = level.shooter;
  const clear = (x: number, y: number, d: number) =>
    paths.every((p) => p.samples.every(([px, py], i) => i % 4 || Math.hypot(px - x, py - y) > d)) &&
    at.every(([px, py]) => Math.hypot(px - x, py - y) > d + 50) &&
    !(type === 'slideX' && Math.abs(y - at[0][1]) < d + 55) &&
    !(type === 'slideY' && Math.abs(x - at[0][0]) < d + 55);

  for (let i = 0, placed = 0; i < 700 && placed < 24; i++) {
    const x = 40 + rng.next() * (W - 80);
    const y = 90 + rng.next() * (H - 130);
    const r = 24 + rng.next() * 26;
    if (!clear(x, y, r + 30)) continue;
    placed++;
    const kind = placed % 6;
    if (kind === 1) column(g, x, y, r, zone.stone);
    else if (kind === 3) carvedBlock(g, rng, x, y, r * 0.75, zone.stone);
    else if (kind === 5) gold(g, rng, x, y);
    else {
      bush(g, rng, x, y, r + 8, zone.leaf, 11);
      if (kind !== 0) flower(g, x, y, zone.flower);
    }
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
    stroke(CFG.ballD + 22, 'rgba(0,0,0,.4)', 6);
    stroke(CFG.ballD + 20, '#6e5a2e');
    stroke(CFG.ballD + 16, zone.stone);
    stroke(CFG.ballD + 6, 'rgba(30,18,6,.75)');
    stroke(CFG.ballD - 6, 'rgba(120,90,50,.35)', 2);
    // zářezy v obrubě
    g.strokeStyle = 'rgba(60,40,10,.6)';
    g.lineWidth = 2;
    for (let s = 0; s < p.length; s += 34) {
      const q = p.posAt(s);
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(q.x - q.ty * side * 22, q.y + q.tx * side * 22);
        g.lineTo(q.x - q.ty * side * 27, q.y + q.tx * side * 27);
        g.stroke();
      }
    }
  }
  return c;
}

/** Kamenné klenby tunelů zarostlé mechem; kreslí se nad koulemi. */
export function makeTunnels(paths: Path[]): HTMLCanvasElement {
  const [c, g] = canvas(W * RES, H * RES);
  g.scale(RES, RES);
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  const rng = new Rng(11);
  for (const p of paths) {
    for (const [a, b] of p.tunnels) {
      for (const [w, style] of [[68, 'rgba(0,0,0,.4)'], [60, '#a8986c'], [44, '#8d7d55']] as const) {
        g.lineWidth = w;
        g.strokeStyle = style;
        trace(g, p, a, b);
      }
      g.strokeStyle = '#4f4228';
      g.lineWidth = 3;
      for (let s = a; s <= b; s += 24) {
        const q = p.posAt(s);
        g.beginPath();
        g.moveTo(q.x - q.ty * 30, q.y + q.tx * 30);
        g.lineTo(q.x + q.ty * 30, q.y - q.tx * 30);
        g.stroke();
      }
      for (let s = a + 10; s < b; s += 36) {
        const q = p.posAt(s);
        const off = (rng.next() - 0.5) * 50;
        bush(g, rng, q.x - q.ty * off, q.y + q.tx * off, 17, ['#3f8f3a', '#63ab3c', '#2c6b34'], 6);
      }
    }
  }
  return c;
}
