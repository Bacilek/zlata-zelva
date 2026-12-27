import { CFG } from '../core/config';
import type { Power } from '../core/chain';

export const COLORS = ['#e5484d', '#2f7fe8', '#2fae4e', '#f0b90b', '#9b4fd6', '#dfe7ee'];
const DARK = ['#7d1319', '#10386f', '#0f5522', '#8a6200', '#47156e', '#6b7a88'];
const R = CFG.ballD / 2;

export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Každá barva má vlastní symbol, aby šla rozeznat i bez barvy. */
function symbol(g: CanvasRenderingContext2D, color: number, r: number): void {
  g.beginPath();
  if (color === 0) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const d = i % 2 ? r * 0.45 : r;
      g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
  } else if (color === 1) {
    g.moveTo(0, -r);
    g.bezierCurveTo(r * 1.2, r * 0.3, r * 0.7, r, 0, r);
    g.bezierCurveTo(-r * 0.7, r, -r * 1.2, r * 0.3, 0, -r);
  } else if (color === 2) {
    g.moveTo(-r, r * 0.7);
    g.quadraticCurveTo(-r * 0.8, -r, r, -r * 0.7);
    g.quadraticCurveTo(r * 0.8, r, -r, r * 0.7);
  } else if (color === 3) {
    g.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  } else if (color === 4) {
    g.moveTo(0, -r);
    g.lineTo(r * 0.8, 0);
    g.lineTo(0, r);
    g.lineTo(-r * 0.8, 0);
  } else {
    g.moveTo(-r, r * 0.65);
    g.lineTo(0, -r * 0.9);
    g.lineTo(r, r * 0.65);
  }
  g.closePath();
  g.fill();
}

function sphere(g: CanvasRenderingContext2D, light: string, dark: string): void {
  const grad = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R);
  grad.addColorStop(0, '#fffbe8');
  grad.addColorStop(0.18, light);
  grad.addColorStop(0.62, light);
  grad.addColorStop(1, dark);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, R, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.55)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(0, 0, R - 0.75, 0, Math.PI * 2);
  g.stroke();
}

const SCALE = 2;
function sprite(draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const [c, g] = canvas(CFG.ballD * SCALE, CFG.ballD * SCALE);
  g.scale(SCALE, SCALE);
  g.translate(R, R);
  draw(g);
  return c;
}

const bases = COLORS.map((col, i) => sprite((g) => sphere(g, col, DARK[i])));
const stone = sprite((g) => {
  sphere(g, '#9a9a92', '#34342f');
  g.strokeStyle = '#2a2a26';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-10, -6);
  g.lineTo(-2, 1);
  g.lineTo(-6, 10);
  g.moveTo(-2, 1);
  g.lineTo(9, -3);
  g.stroke();
});

/** Perla; `roll` je ujetá dráha, podle ní se symbol odvaluje ve směru `angle`. */
export function drawBall(g: CanvasRenderingContext2D, x: number, y: number, color: number, roll = 0, angle = 0, time = 0, scale = 1): void {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = 'rgba(0,0,0,.38)';
  g.beginPath();
  g.ellipse(3, 6, R * 0.95, R * 0.8, 0, 0, Math.PI * 2);
  g.fill();
  if (color === 7) {
    const grad = g.createConicGradient(time * 3, 0, 0);
    COLORS.slice(0, 5).concat(COLORS[0]).forEach((c, i) => grad.addColorStop(i / 5, c));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, R, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath();
    g.arc(-5, -6, 4, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return;
  }
  g.drawImage(color < 0 ? stone : bases[color], -R, -R, CFG.ballD, CFG.ballD);
  if (color >= 0) {
    g.beginPath();
    g.arc(0, 0, R - 0.5, 0, Math.PI * 2);
    g.clip();
    g.rotate(angle);
    // žilky v kameni se valí spolu se znakem, aby bylo vidět kutálení
    for (let k = 0; k < 4; k++) {
      const phase = roll / R + (k * Math.PI) / 2 + Math.PI / 4;
      const depth = Math.cos(phase);
      if (depth <= 0.05) continue;
      const x = Math.sin(phase) * R;
      g.strokeStyle = k % 2 ? 'rgba(0,0,0,.3)' : 'rgba(255,255,255,.35)';
      g.lineWidth = 3 * depth;
      g.beginPath();
      g.moveTo(x - 2, -R);
      g.quadraticCurveTo(x + (k % 2 ? 7 : -7) * depth, 0, x + 2, R);
      g.stroke();
    }
    for (const phase of [0, 1, 2].map((k) => roll / R + (k * Math.PI * 2) / 3)) {
      const depth = Math.cos(phase);
      if (depth <= 0.05) continue;
      g.save();
      g.translate(Math.sin(phase) * R * 0.85, 0);
      g.scale(depth, 1);
      // vyrytý znak: tmavá hrana a světlá výplň
      g.translate(1.2, 1.4);
      g.fillStyle = 'rgba(0,0,0,.5)';
      symbol(g, color, R * 0.48);
      g.translate(-1.2, -1.4);
      g.fillStyle = color === 5 ? '#5b6c7c' : 'rgba(255,248,222,.88)';
      symbol(g, color, R * 0.48);
      g.restore();
    }
  }
  g.restore();
}

export const POWER_ICON: Record<Power, string> = {
  slow: '⏳', reverse: '⏪', aim: '🎯', bomb: '💥', lightning: '⚡', laser: '🔆', triple: '🔱', cannon: '💣', multi: '×2',
};

export function drawPower(g: CanvasRenderingContext2D, x: number, y: number, power: Power, time: number, fading: boolean): void {
  if (fading && Math.sin(time * 14) < 0) return;
  g.save();
  g.translate(x, y);
  g.strokeStyle = `rgba(255,255,255,${0.65 + 0.35 * Math.sin(time * 6)})`;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, R - 1, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(0,0,0,.55)';
  g.beginPath();
  g.arc(0, 0, R * 0.68, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.font = `bold ${power === 'multi' ? 14 : 16}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(POWER_ICON[power], 0, 1);
  g.restore();
}
