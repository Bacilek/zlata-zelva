import { drawBall } from './sprites';

/** Kamenná želva se zlatým krunýřem, pohled shora. Hlava míří ve směru `angle`. */
export function drawTurtle(g: CanvasRenderingContext2D, x: number, y: number, angle: number, current: number, next: number, time: number, recoil: number, stunned: boolean): void {
  g.save();
  g.translate(x, y);
  g.rotate(angle + Math.PI / 2);
  g.fillStyle = 'rgba(0,25,40,.3)';
  g.beginPath();
  g.ellipse(6, 10, 50, 54, 0, 0, Math.PI * 2);
  g.fill();

  const paddle = Math.sin(time * 2.2) * 0.12;
  g.fillStyle = '#4f8f6a';
  g.strokeStyle = '#2c5a41';
  g.lineWidth = 2;
  for (const [fx, fy, a, len] of [[-38, -24, -0.7, 24], [38, -24, 0.7, 24], [-34, 34, -2.4, 18], [34, 34, 2.4, 18]]) {
    g.beginPath();
    g.ellipse(fx, fy, 11, len, a + (fx < 0 ? paddle : -paddle), 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  const headY = -52 + recoil * 10;
  drawBall(g, 0, headY - 16, current, 0, Math.PI / 2, time, 0.92);
  g.fillStyle = '#5da37a';
  g.beginPath();
  g.ellipse(0, headY + 10, 19, 22, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#e8c45a';
  g.beginPath();
  g.moveTo(-9, headY - 8);
  g.quadraticCurveTo(0, headY - 17, 9, headY - 8);
  g.quadraticCurveTo(0, headY - 4, -9, headY - 8);
  g.fill();
  for (const ex of [-11, 11]) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(ex, headY + 4, 6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#14251c';
    if (stunned) g.fillRect(ex - 4, headY + 3, 8, 2.5);
    else {
      g.beginPath();
      g.arc(ex, headY + 2.5, 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  const shell = g.createRadialGradient(-12, -14, 4, 0, 0, 46);
  shell.addColorStop(0, '#ffeb9c');
  shell.addColorStop(0.55, '#e2a92b');
  shell.addColorStop(1, '#8a5a0e');
  g.fillStyle = shell;
  g.strokeStyle = '#6b4408';
  g.lineWidth = 4;
  g.beginPath();
  g.ellipse(0, 6, 39, 43, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    g.moveTo(Math.cos(a) * 20, 6 + Math.sin(a) * 20);
    g.lineTo(Math.cos(a) * 39, 6 + Math.sin(a) * 42);
    g.moveTo(Math.cos(a) * 20, 6 + Math.sin(a) * 20);
    g.lineTo(Math.cos(a + Math.PI / 3) * 20, 6 + Math.sin(a + Math.PI / 3) * 20);
  }
  g.stroke();
  drawBall(g, 0, 8, next, 0, Math.PI / 2, time, 0.68);
  g.restore();
}

/** Mušlový oltář pod želvou. */
export function drawPedestal(g: CanvasRenderingContext2D, x: number, y: number, active: boolean, time: number): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(0,25,40,.3)';
  g.beginPath();
  g.arc(5, 8, 58, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    g.fillStyle = i % 2 ? '#f4d9d0' : '#eac3bb';
    g.beginPath();
    g.arc(Math.cos(a) * 44, Math.sin(a) * 44, 16, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#e9e4d4';
  g.beginPath();
  g.arc(0, 0, 48, 0, Math.PI * 2);
  g.fill();
  if (!active) {
    g.strokeStyle = `rgba(255,235,140,${0.5 + 0.5 * Math.sin(time * 5)})`;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, 34, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

/** Propast: vír v kamenném věnci. Čím blíž řetěz, tím víc žhne. */
export function drawAbyss(g: CanvasRenderingContext2D, x: number, y: number, time: number, danger: number): void {
  g.save();
  g.translate(x, y);
  const heat = Math.max(0, (danger - 0.6) / 0.4);
  const r = 34 + heat * 6 * (1 + Math.sin(time * 10));
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    g.fillStyle = i % 2 ? '#cfc7ae' : '#aaa288';
    g.beginPath();
    g.arc(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5), 11, 0, Math.PI * 2);
    g.fill();
  }
  const grad = g.createRadialGradient(0, 0, 2, 0, 0, r);
  grad.addColorStop(0, '#000');
  grad.addColorStop(0.7, heat ? `rgb(${60 + heat * 170},10,40)` : '#06243a');
  grad.addColorStop(1, '#1b6a86');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(190,240,255,.5)';
  g.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    for (let k = 0; k <= 12; k++) {
      const a = time * (2 + heat * 4) + (i * Math.PI) / 2 + k * 0.22;
      const d = r * (1 - k / 13);
      g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    g.stroke();
  }
  g.restore();
}

const BODY = ['#e0603f', '#4f8f57', '#c98ad8', '#7a4f9f', '#d2432c', '#2f6f8a'];

/** Mořští bossové: krab, úhoř, medúza, chobotnice, ďas, strážce. */
export function drawBoss(g: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number, time: number, hurt: number): void {
  g.save();
  g.translate(x, y);
  const col = hurt > 0 ? '#ffffff' : BODY[kind];
  g.strokeStyle = col;
  g.fillStyle = col;
  g.lineCap = 'round';
  const wave = Math.sin(time * 3);
  if (kind === 0) {
    g.lineWidth = 9;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(s * r * 0.7, i * 14 - 4);
        g.quadraticCurveTo(s * r * 1.35, i * 18 - 20 + wave * 4, s * r * 1.45, i * 22 + 6);
        g.stroke();
      }
      g.beginPath();
      g.arc(s * r * 1.15, -r * 0.6 + wave * 5, r * 0.36, 0.5, Math.PI * 2 - 0.2);
      g.lineTo(s * r * 1.15, -r * 0.6 + wave * 5);
      g.fill();
    }
  } else if (kind === 1) {
    g.lineWidth = 26;
    g.beginPath();
    for (let i = 0; i <= 14; i++) g.lineTo(-r * 2 + i * r * 0.2, Math.sin(time * 4 + i * 0.7) * 16);
    g.stroke();
  } else if (kind === 2 || kind === 3) {
    g.lineWidth = kind === 2 ? 5 : 14;
    for (let i = 0; i < 8; i++) {
      const bx = -r * 0.8 + (i * r * 1.6) / 7;
      g.beginPath();
      g.moveTo(bx, 10);
      g.quadraticCurveTo(bx + Math.sin(time * 3 + i) * 24, r * 0.8, bx + Math.sin(time * 2 + i) * 14, r * 1.35);
      g.stroke();
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + (kind === 5 ? time * 0.4 : 0);
      g.beginPath();
      g.moveTo(Math.cos(a - 0.2) * r * 0.9, Math.sin(a - 0.2) * r * 0.9);
      g.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4);
      g.lineTo(Math.cos(a + 0.2) * r * 0.9, Math.sin(a + 0.2) * r * 0.9);
      g.fill();
    }
  }
  g.beginPath();
  g.ellipse(0, 0, r, r * (kind === 0 ? 0.72 : 0.9), 0, kind === 2 ? Math.PI : 0, Math.PI * 2);
  g.fill();
  if (kind === 4) {
    g.strokeStyle = col;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -r * 0.8);
    g.quadraticCurveTo(r * 0.7, -r * 1.7, r, -r * 0.9);
    g.stroke();
    g.fillStyle = '#fff3a0';
    g.beginPath();
    g.arc(r, -r * 0.85, 10 + wave * 2, 0, Math.PI * 2);
    g.fill();
  }
  for (const s of [-1, 1]) {
    g.fillStyle = kind === 5 ? '#ffe27a' : '#fff';
    g.beginPath();
    g.arc(s * r * 0.33, -r * 0.18, r * 0.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1a0d12';
    g.beginPath();
    g.arc(s * r * 0.33, -r * 0.13, r * 0.09, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#1a0d12';
  g.lineWidth = 4;
  // zamračené obočí
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * r * 0.58, -r * 0.5);
    g.lineTo(s * r * 0.12, -r * 0.34);
  }
  g.stroke();
  g.beginPath();
  g.arc(0, r * (0.55), r * 0.3, 1.15 * Math.PI, 1.85 * Math.PI);
  g.stroke();
  g.restore();
}
