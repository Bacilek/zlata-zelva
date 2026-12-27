import { drawBall } from './sprites';

/** Kamenný želví idol se zlatým krunýřem, pohled shora. Hlava míří ve směru `angle`. */
export function drawTurtle(g: CanvasRenderingContext2D, x: number, y: number, angle: number, current: number, next: number, time: number, recoil: number, stunned: boolean): void {
  g.save();
  g.translate(x, y);
  g.rotate(angle + Math.PI / 2);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(7, 11, 50, 54, 0, 0, Math.PI * 2);
  g.fill();
  g.translate(0, recoil * 6);

  g.strokeStyle = '#3d4a22';
  g.lineWidth = 2.5;
  g.lineJoin = 'round';
  // hranaté tesané tlapy
  for (const [fx, fy, a] of [[-37, -22, -0.75], [37, -22, 0.75], [-35, 33, -2.3], [35, 33, 2.3]]) {
    g.save();
    g.translate(fx, fy);
    g.rotate(a);
    g.fillStyle = '#8c9a52';
    g.beginPath();
    g.moveTo(-10, 10);
    g.lineTo(-13, -14);
    g.lineTo(-5, -22);
    g.lineTo(5, -22);
    g.lineTo(13, -14);
    g.lineTo(10, 10);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    for (const k of [-5, 3]) {
      g.moveTo(k, -22);
      g.lineTo(k + 1, -13);
    }
    g.stroke();
    g.restore();
  }

  const headY = -52 + recoil * 6;
  g.fillStyle = '#9aa85e';
  g.beginPath();
  g.moveTo(-18, headY + 26);
  g.lineTo(-21, headY);
  g.lineTo(-13, headY - 16);
  g.lineTo(13, headY - 16);
  g.lineTo(21, headY);
  g.lineTo(18, headY + 26);
  g.closePath();
  g.fill();
  g.stroke();
  drawBall(g, 0, headY - 17, current, 0, Math.PI / 2, time, 0.92);
  for (const ex of [-12, 12]) {
    g.fillStyle = '#2b2a10';
    g.beginPath();
    g.arc(ex, headY + 3, 6.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = stunned ? '#777' : '#7dffd0';
    g.beginPath();
    if (stunned) g.rect(ex - 4, headY + 2, 8, 2.5);
    else g.arc(ex, headY + 3, 3.5 + Math.sin(time * 4) * 0.5 + recoil * 1.5, 0, Math.PI * 2);
    g.fill();
  }

  const shell = g.createRadialGradient(-12, -14, 4, 0, 0, 46);
  shell.addColorStop(0, '#fff0a8');
  shell.addColorStop(0.5, '#d9a526');
  shell.addColorStop(1, '#6e4707');
  g.fillStyle = shell;
  g.strokeStyle = '#4d3205';
  g.lineWidth = 4;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    g.lineTo(Math.cos(a) * 41, 6 + Math.sin(a) * 45);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    g.moveTo(Math.cos(a) * 22, 7 + Math.sin(a) * 22);
    g.lineTo(Math.cos(a) * 40, 6 + Math.sin(a) * 44);
    g.moveTo(Math.cos(a) * 22, 7 + Math.sin(a) * 22);
    g.lineTo(Math.cos(a + Math.PI / 4) * 22, 7 + Math.sin(a + Math.PI / 4) * 22);
  }
  g.stroke();
  g.fillStyle = '#3a2804';
  g.beginPath();
  g.arc(0, 7, 15, 0, Math.PI * 2);
  g.fill();
  drawBall(g, 0, 7, next, 0, Math.PI / 2, time, 0.68);
  g.restore();
}

/** Kamenný sluneční kotouč pod idolem. */
export function drawPedestal(g: CanvasRenderingContext2D, x: number, y: number, active: boolean, time: number): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.arc(6, 9, 62, 0, Math.PI * 2);
  g.fill();
  for (const [r, col] of [[62, '#6e5a2e'], [58, '#c2b48c'], [46, '#8d7d55'], [42, '#b8a87c']] as const) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 16; i++) {
    g.rotate(Math.PI / 8);
    g.fillStyle = i % 2 ? '#e6b93c' : '#7a6838';
    g.beginPath();
    g.moveTo(47, -5);
    g.lineTo(57, 0);
    g.lineTo(47, 5);
    g.fill();
  }
  if (!active) {
    g.strokeStyle = `rgba(125,255,208,${0.5 + 0.5 * Math.sin(time * 5)})`;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 0, 32, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

/** Propast: studna s kamennými zuby. Čím blíž řetěz, tím víc žhne a zuby se rozevírají. */
export function drawAbyss(g: CanvasRenderingContext2D, x: number, y: number, time: number, danger: number): void {
  g.save();
  g.translate(x, y);
  const heat = Math.max(0, (danger - 0.6) / 0.4);
  const r = 36 + heat * 7 * (1 + Math.sin(time * 10));
  g.fillStyle = '#6e5a2e';
  g.beginPath();
  g.arc(0, 0, r + 14, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#b8a87c';
  g.beginPath();
  g.arc(0, 0, r + 10, 0, Math.PI * 2);
  g.fill();
  const grad = g.createRadialGradient(0, 0, 2, 0, 0, r);
  grad.addColorStop(0, heat ? `rgb(${120 + heat * 135},${60 * heat},0)` : '#000');
  grad.addColorStop(0.75, heat ? '#3a0a02' : '#120a02');
  grad.addColorStop(1, '#3c2c10');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.rotate(time * (0.25 + heat * 1.5));
  g.fillStyle = '#efe3bd';
  for (let i = 0; i < 10; i++) {
    g.rotate(Math.PI / 5);
    g.beginPath();
    g.moveTo(r + 1, -8);
    g.lineTo(r - 13 - heat * 5, 0);
    g.lineTo(r + 1, 8);
    g.fill();
  }
  g.restore();
}

const ACCENT = ['#6fae3a', '#2fa877', '#4aa8d8', '#9a6fd0', '#ff6a2a', '#f4c430'];

/** Strážci chrámu: oživlé kamenné masky. */
export function drawBoss(g: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number, time: number, hurt: number): void {
  g.save();
  g.translate(x, y + Math.sin(time * 2.4) * 5);
  const accent = hurt > 0 ? '#ffffff' : ACCENT[kind];
  const stone = hurt > 0 ? '#ffffff' : kind === 5 ? '#d9b84e' : '#a89c7a';
  g.lineJoin = 'round';
  g.strokeStyle = '#3a2e18';
  g.lineWidth = 4;

  // koruna z per, rohů nebo plamenů podle strážce
  const n = 7 + kind;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const len = r * (1.5 + (kind === 4 ? Math.sin(time * 9 + i) * 0.18 : kind === 0 ? (i % 2) * 0.18 : 0.08));
    g.fillStyle = i % 2 ? accent : '#e6b93c';
    g.beginPath();
    g.moveTo(Math.cos(a - 0.2) * r * 0.8, Math.sin(a - 0.2) * r * 0.8);
    g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    g.lineTo(Math.cos(a + 0.2) * r * 0.8, Math.sin(a + 0.2) * r * 0.8);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // náušnice
  for (const s of [-1, 1]) {
    g.fillStyle = accent;
    g.beginPath();
    g.arc(s * r * 1.12, r * 0.15 + Math.sin(time * 3 + s) * 3, r * 0.24, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.fillStyle = stone;
  g.beginPath();
  g.moveTo(-r, -r * 0.62);
  g.lineTo(-r * 0.5, -r * 0.9);
  g.lineTo(r * 0.5, -r * 0.9);
  g.lineTo(r, -r * 0.62);
  g.lineTo(r * 0.82, r * 0.6);
  g.lineTo(r * 0.4, r * 1.02);
  g.lineTo(-r * 0.4, r * 1.02);
  g.lineTo(-r * 0.82, r * 0.6);
  g.closePath();
  g.fill();
  g.stroke();
  for (const s of [-1, 1]) {
    g.fillStyle = '#241a0a';
    g.beginPath();
    g.moveTo(s * r * 0.68, -r * 0.42);
    g.lineTo(s * r * 0.14, -r * 0.18);
    g.lineTo(s * r * 0.22, r * 0.08);
    g.lineTo(s * r * 0.6, r * 0.02);
    g.closePath();
    g.fill();
    g.fillStyle = accent;
    g.beginPath();
    g.arc(s * r * 0.39, -r * 0.1, r * (0.09 + Math.sin(time * 5) * 0.015), 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.moveTo(0, -r * 0.6);
  g.lineTo(0, r * 0.22);
  g.moveTo(-r * 0.18, r * 0.28);
  g.lineTo(r * 0.18, r * 0.28);
  g.stroke();
  const open = r * (0.12 + Math.max(0, Math.sin(time * 1.7)) * 0.12);
  g.fillStyle = '#241a0a';
  g.fillRect(-r * 0.48, r * 0.48, r * 0.96, open + 8);
  g.fillStyle = '#efe3bd';
  for (let i = 0; i < 5; i++) {
    const tx = -r * 0.44 + i * r * 0.19;
    g.beginPath();
    g.moveTo(tx, r * 0.48);
    g.lineTo(tx + r * 0.07, r * 0.48 + 10);
    g.lineTo(tx + r * 0.14, r * 0.48);
    g.moveTo(tx, r * 0.48 + open + 8);
    g.lineTo(tx + r * 0.07, r * 0.48 + open - 2);
    g.lineTo(tx + r * 0.14, r * 0.48 + open + 8);
    g.fill();
  }
  g.restore();
}
