import { W, H, CFG } from '../core/config';
import { Game, type GameEvent } from '../core/game';
import { COLORS, drawBall, drawPower } from './sprites';
import { makeBackground, makeTunnels } from './scenery';
import { drawAbyss, drawBoss, drawPedestal, drawTurtle } from './characters';

interface Particle { x: number; y: number; vx: number; vy: number; t: number; color: string; size: number }
interface Floater { x: number; y: number; t: number; age: number; text: string; big: boolean }
interface Ring { x: number; y: number; t: number; r: number; color: string }

export interface Hud {
  title: string;
  lives: number | null;
  baseScore: number;
}

export class Renderer {
  private bg: HTMLCanvasElement;
  private tunnels: HTMLCanvasElement;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private rings: Ring[] = [];
  private shakePower = 8;
  private time = 0;
  private recoil = 0;
  private shake = 0;

  constructor(private g: CanvasRenderingContext2D, private game: Game) {
    this.bg = makeBackground(game.level, game.paths);
    this.tunnels = makeTunnels(game.paths);
  }

  handle(e: GameEvent): void {
    if (e.type === 'shoot') this.recoil = 1;
    if (e.type === 'match') {
      const color = e.color! < 0 ? '#aaa' : COLORS[e.color!] ?? '#fff';
      this.burst(e.x, e.y, color, 11);
      this.rings.push({ x: e.x, y: e.y, t: 0.28, r: 14, color });
    }
    if (e.type === 'shoot') this.rings.push({ x: e.x, y: e.y, t: 0.18, r: 44, color: '#ffe9a0' });
    if (e.type === 'clack') this.burst(e.x, e.y, '#e8dcb4', 6);
    if (e.type === 'coin' || e.type === 'bosshit') this.burst(e.x, e.y, '#ffe27a', 18);
    if (e.type === 'shield') this.burst(e.x, e.y, '#9fe8ff', 8);
    if (e.type === 'combo' || e.type === 'stun' || e.type === 'zuma' || (e.type === 'power' && e.text === 'Výbuch')) {
      this.shake = 0.25;
      this.shakePower = 8 + Math.min(e.n ?? 1, 6) * 2;
    }
    if (e.text && e.type !== 'match') {
      const big = e.type === 'zuma' || e.type === 'wave' || e.type === 'combo';
      this.floaters.push({ x: Math.max(120, Math.min(W - 120, e.x)), y: e.y - (e.type === 'bonus' ? 0 : e.type === 'combo' ? 58 : 26), t: big ? 1.6 : 1.1, age: 0, text: e.text, big });
    }
  }

  private burst(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 190;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.35 + Math.random() * 0.35, color, size: 2 + Math.random() * 4 });
    }
  }

  draw(dt: number, hud: Hud): void {
    const g = this.g;
    const game = this.game;
    this.time += dt;
    this.recoil = Math.max(0, this.recoil - dt * 8);
    this.shake = Math.max(0, this.shake - dt);
    g.save();
    if (this.shake > 0) g.translate((Math.random() - 0.5) * this.shakePower, (Math.random() - 0.5) * this.shakePower);
    g.drawImage(this.bg, 0, 0, W, H);

    game.paths.forEach((p) => {
      const end = p.posAt(p.length);
      drawAbyss(g, end.x, end.y, this.time, game.danger);
    });

    g.drawImage(this.tunnels, 0, 0, W, H);
    game.chains.forEach((c, i) => {
      const path = game.paths[i];
      for (let k = c.balls.length - 1; k >= 0; k--) {
        const b = c.balls[k];
        if (!game.visible(i, b) || b.s > path.length) continue;
        const p = path.posAt(b.s);
        const angle = Math.atan2(p.ty, p.tx);
        drawBall(g, p.x, p.y, b.color, b.s, angle, this.time, 0.6 + 0.4 * b.w);
        if (b.power) drawPower(g, p.x, p.y, b.power, this.time, b.powerT < 3);
      }
    });

    for (const coin of game.coins) this.drawFlower(coin.x, coin.y, coin.t);
    this.drawBossLayer();
    this.drawShooter();

    for (const s of game.shots) {
      if (s.kind === 'laser') {
        g.strokeStyle = '#fff6a8';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(s.x, s.y);
        g.lineTo(s.x - s.vx * 0.045, s.y - s.vy * 0.045);
        g.stroke();
      } else {
        const color = COLORS[s.color] ?? '#ffffff';
        g.fillStyle = color;
        for (let k = 1; k <= 5; k++) {
          g.globalAlpha = 0.35 - k * 0.055;
          g.beginPath();
          g.arc(s.x - s.vx * k * 0.008, s.y - s.vy * k * 0.008, 16 - k * 1.8, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        drawBall(g, s.x, s.y, s.color, 0, 0, this.time, s.kind === 'cannon' ? 2 : 1);
      }
    }

    this.rings = this.rings.filter((r) => (r.t -= dt) > 0);
    for (const r of this.rings) {
      r.r += 150 * dt;
      g.globalAlpha = Math.min(1, r.t * 4);
      g.strokeStyle = r.color;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;

    this.particles = this.particles.filter((p) => (p.t -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      g.globalAlpha = Math.min(1, p.t * 3);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    this.floaters = this.floaters.filter((f) => (f.t -= dt) > 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (const f of this.floaters) {
      f.y -= 30 * dt;
      f.age += dt;
      g.globalAlpha = Math.min(1, f.t * 2.5);
      const pop = 1 + Math.max(0, 0.18 - f.age) * 3;
      g.font = `900 ${Math.round((f.big ? 44 : 25) * pop)}px Georgia, serif`;
      g.strokeStyle = '#3b2503';
      g.lineWidth = 6;
      g.strokeText(f.text, f.x, f.y);
      g.fillStyle = '#ffe680';
      g.fillText(f.text, f.x, f.y);
    }
    g.globalAlpha = 1;
    g.restore();

    if (game.danger > 0.75 && game.state === 'play') {
      g.strokeStyle = `rgba(255,50,50,${0.25 + 0.25 * Math.sin(this.time * 8)})`;
      g.lineWidth = 18;
      g.strokeRect(0, 0, W, H);
    }
    this.drawHud(hud);
  }

  private drawFlower(x: number, y: number, t: number): void {
    const g = this.g;
    if (t < 2 && Math.sin(this.time * 14) < 0) return;
    g.save();
    g.translate(x, y);
    g.rotate(this.time);
    const pulse = 1 + 0.08 * Math.sin(this.time * 5);
    g.scale(pulse, pulse);
    g.fillStyle = '#ff8fb1';
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.ellipse(0, -15, 9, 14, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#ffd84a';
    g.beginPath();
    g.arc(0, 0, 10, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  private drawBossLayer(): void {
    const g = this.g;
    const game = this.game;
    const b = game.boss;
    const def = game.level.boss;
    if (!b || !def) return;
    drawBoss(g, def.kind, b.x, b.y, def.r, b.t, b.hurt);
    g.strokeStyle = '#bff1ff';
    g.lineWidth = 9;
    g.lineCap = 'round';
    for (const a of game.shieldAngles()) {
      g.beginPath();
      g.arc(b.x, b.y, def.r + 14, a - 0.55, a + 0.55);
      g.stroke();
    }
    for (const o of game.orbs) {
      g.fillStyle = 'rgba(180,80,255,.35)';
      g.beginPath();
      g.arc(o.x, o.y, 19 + Math.sin(this.time * 12) * 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#d7a0ff';
      g.beginPath();
      g.arc(o.x, o.y, 11, 0, Math.PI * 2);
      g.fill();
    }
  }

  private drawShooter(): void {
    const g = this.g;
    const game = this.game;
    const { type, at } = game.level.shooter;
    if (type === 'slideX' || type === 'slideY') {
      g.strokeStyle = 'rgba(194,180,140,.9)';
      g.lineWidth = 16;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(...at[0]);
      g.lineTo(...at[1]);
      g.stroke();
    } else at.forEach((p, i) => drawPedestal(g, p[0], p[1], i === game.pos, this.time));

    if (game.aimT > 0) {
      g.strokeStyle = 'rgba(255,255,255,.65)';
      g.lineWidth = 3;
      g.setLineDash([10, 10]);
      g.lineDashOffset = -this.time * 60;
      g.beginPath();
      g.moveTo(game.sx, game.sy);
      g.lineTo(game.sx + Math.cos(game.angle) * 1500, game.sy + Math.sin(game.angle) * 1500);
      g.stroke();
      g.setLineDash([]);
    }
    drawTurtle(g, game.sx, game.sy, game.angle, game.current, game.next, this.time, this.recoil, game.stunT > 0);
  }

  private drawHud(hud: Hud): void {
    const g = this.g;
    const game = this.game;
    g.fillStyle = 'rgba(38,26,10,.88)';
    g.fillRect(0, 0, W, 44);
    g.fillStyle = '#c99a2e';
    g.fillRect(0, 44, W, 3);
    g.textBaseline = 'middle';
    g.fillStyle = '#fff3c4';
    g.font = 'bold 20px Georgia, serif';
    g.textAlign = 'left';
    g.fillText(hud.title, 16, 23);
    g.textAlign = 'right';
    g.fillText(`Body ${(hud.baseScore + game.score).toLocaleString('cs-CZ')}`, W - 180, 23);
    if (hud.lives !== null) g.fillText(`Životy ${hud.lives}`, W - 82, 23);

    const x = 420;
    const w = 320;
    const bar = (value: number, color: string, label: string) => {
      g.fillStyle = '#17100a';
      g.fillRect(x, 10, w, 24);
      g.fillStyle = color;
      g.fillRect(x, 10, w * value, 24);
      g.strokeStyle = '#e9d9a0';
      g.lineWidth = 2;
      g.strokeRect(x, 10, w, 24);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.font = 'bold 15px system-ui, sans-serif';
      g.fillText(label, x + w / 2, 23);
    };
    if (game.boss) bar(game.boss.hp / game.level.boss!.hp, '#d9364f', game.level.boss!.name);
    else if (game.opts.timeLimit) {
      const left = Math.max(0, game.opts.timeLimit - game.time);
      bar(left / game.opts.timeLimit, '#2f7fe8', `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`);
    } else if (game.opts.endless) bar(1, '#2fae4e', 'Nekonečný proud');
    else bar(game.fill, game.full ? '#2fae4e' : '#d8a017', game.full ? 'Vyčisti dráhu!' : 'Poklad');

    // krunýřová vlna
    const ready = game.wave >= CFG.waveNeed;
    g.fillStyle = '#17100a';
    g.fillRect(755, 10, 150, 24);
    g.fillStyle = ready ? '#2f9e5a' : '#3f6a3a';
    g.fillRect(755, 10, 150 * Math.min(1, game.wave / CFG.waveNeed), 24);
    g.strokeStyle = ready && Math.sin(this.time * 7) > 0 ? '#ffffff' : '#c9b47a';
    g.strokeRect(755, 10, 150, 24);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.font = 'bold 14px system-ui, sans-serif';
    g.fillText(ready ? 'VLNA!  klávesa Q' : 'Krunýřová vlna', 830, 23);
  }
}
