import { CFG, W, H } from './config';
import { Chain, STONE, makeBall, type Ball, type Power } from './chain';
import { Path } from './path';
import { Rng } from './rng';
import type { LevelDef } from './level';

export type State = 'intro' | 'play' | 'dying' | 'won' | 'lost';

/** Perla 7 je duhová: přebere barvu, do které narazí. */
export const RAINBOW = 7;

export interface Shot {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  kind: 'ball' | 'laser' | 'pierce' | 'cannon';
  /** Mezery, kterými střela proletěla: id perly před mezerou → šířka. */
  gaps: Map<number, number>;
}

export interface GameEvent {
  type:
    | 'shoot' | 'insert' | 'match' | 'combo' | 'power' | 'coin' | 'gap' | 'series' | 'swap'
    | 'clack' | 'roll' | 'jump' | 'zuma' | 'win' | 'danger' | 'lose' | 'bosshit' | 'shield' | 'stun' | 'wave' | 'bonus';
  x: number;
  y: number;
  color?: number;
  n?: number;
  text?: string;
}

export interface Options {
  seed: number;
  speedMul?: number;
  extraColors?: number;
  /** Výzva: jen na čas, bez ukazatele cíle. */
  timeLimit?: number;
  /** Nekonečný režim: ukazatel se nikdy nenaplní. */
  endless?: boolean;
}

interface Pending {
  ball: Ball;
  chain: number;
  gapBonus: number;
  wild: boolean;
}

export interface Coin { x: number; y: number; t: number }
export interface Orb { x: number; y: number; vx: number; vy: number }

const D = CFG.ballD;

export class Game {
  readonly paths: Path[];
  readonly chains: Chain[];
  readonly rng: Rng;
  state: State = 'intro';
  time = 0;
  score = 0;
  progress = 0;
  full = false;
  events: GameEvent[] = [];
  shots: Shot[] = [];
  coins: Coin[] = [];
  orbs: Orb[] = [];

  pos = 0;
  sx: number;
  sy: number;
  aimX = W / 2;
  aimY = 0;
  angle = -Math.PI / 2;
  current = 0;
  next = 0;
  reloadT = 0;
  stunT = 0;

  slowT = 0;
  reverseT = 0;
  aimT = 0;
  multiT = 0;
  laser = 0;
  triple = 0;
  cannon = 0;
  wave = 0;

  series = 0;
  boss?: { x: number; y: number; hp: number; t: number; attack: number; hurt: number };

  private comboN: number[] = [];
  private pending: Pending[] = [];
  private powerT: number = CFG.powerEvery;
  private coinT: number = CFG.coinEvery;
  private shotId = 1;
  private introDone: boolean[] = [];
  private rollStep = 0;
  private dangerT = 0;

  constructor(readonly level: LevelDef, readonly opts: Options) {
    this.rng = new Rng(opts.seed);
    this.paths = level.paths.map((p) => new Path(p));
    this.chains = this.paths.map(() => new Chain());
    this.comboN = this.paths.map(() => 0);
    this.introDone = this.paths.map(() => false);
    [this.sx, this.sy] = level.shooter.at[0];
    if (level.boss) this.boss = { x: level.boss.x, y: level.boss.y, hp: level.boss.hp, t: 0, attack: 3, hurt: 0 };
    this.chains.forEach((_, i) => this.spawn(i));
    this.current = this.pickColor();
    this.next = this.pickColor();
  }

  get colorCount(): number {
    return Math.min(6, this.level.colors + (this.opts.extraColors ?? 0));
  }

  get fill(): number {
    return this.opts.endless || this.opts.timeLimit || this.boss ? 0 : Math.min(1, this.progress / this.level.target);
  }

  /** Jak blízko propasti je nejvzdálenější řetěz (0..1). */
  get danger(): number {
    let d = 0;
    this.chains.forEach((c, i) => {
      if (c.balls.length) d = Math.max(d, c.balls[0].s / this.paths[i].length);
    });
    return d;
  }

  visible(chain: number, b: Ball): boolean {
    return b.s >= 0 && !this.paths[chain].inTunnel(b.s);
  }

  // ---------- vstupy ----------

  aim(x: number, y: number): void {
    this.aimX = x;
    this.aimY = y;
    const { type, at } = this.level.shooter;
    if (type === 'slideX') {
      this.sx = Math.max(at[0][0], Math.min(at[1][0], x));
      this.angle = y < this.sy ? -Math.PI / 2 : Math.PI / 2;
    } else if (type === 'slideY') {
      this.sy = Math.max(at[0][1], Math.min(at[1][1], y));
      this.angle = x < this.sx ? Math.PI : 0;
    } else {
      this.angle = Math.atan2(y - this.sy, x - this.sx);
    }
  }

  /** Index druhého oltáře, pokud je pod kurzorem. */
  pedestalAt(x: number, y: number): number {
    if (this.level.shooter.type !== 'dual') return -1;
    return this.level.shooter.at.findIndex((p, i) => i !== this.pos && Math.hypot(p[0] - x, p[1] - y) < 60);
  }

  click(x: number, y: number): void {
    const j = this.pedestalAt(x, y);
    if (j >= 0) {
      this.pos = j;
      [this.sx, this.sy] = this.level.shooter.at[j];
      this.emit({ type: 'jump', x: this.sx, y: this.sy });
      this.aim(x, y - 1);
      return;
    }
    this.aim(x, y);
    this.fire();
  }

  swap(): void {
    [this.current, this.next] = [this.next, this.current];
    this.emit({ type: 'swap', x: this.sx, y: this.sy });
  }

  fire(): boolean {
    if (this.state !== 'play' || this.reloadT > 0 || this.stunT > 0) return false;
    const speed = this.aimT > 0 ? CFG.fastShotSpeed : CFG.shotSpeed;
    const shot = (a: number, kind: Shot['kind'], color: number) =>
      this.shots.push({
        id: this.shotId++,
        x: this.sx + Math.cos(a) * 46,
        y: this.sy + Math.sin(a) * 46,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        color,
        kind,
        gaps: new Map(),
      });
    if (this.cannon > 0) {
      this.cannon--;
      shot(this.angle, 'cannon', this.current);
    } else if (this.laser > 0) {
      this.laser--;
      shot(this.angle, 'laser', this.current);
    } else if (this.triple > 0) {
      this.triple--;
      for (const off of [-0.16, 0, 0.16]) shot(this.angle + off, 'pierce', this.current);
    } else {
      shot(this.angle, 'ball', this.current);
      this.current = this.next;
      this.next = this.pickColor();
    }
    this.reloadT = CFG.reload;
    this.emit({ type: 'shoot', x: this.sx, y: this.sy });
    return true;
  }

  /** Krunýřová vlna: odtlačí všechny řetězy. */
  useWave(): void {
    if (this.wave < CFG.waveNeed || this.state !== 'play') return;
    this.wave = 0;
    this.reverseT = Math.max(this.reverseT, 1.8);
    this.emit({ type: 'wave', x: this.sx, y: this.sy, text: 'Krunýřová vlna!' });
  }

  // ---------- simulace ----------

  update(dt: number): void {
    if (this.state === 'won' || this.state === 'lost') return;
    if (this.state === 'dying') {
      this.drain(dt);
      return;
    }
    this.reloadT = Math.max(0, this.reloadT - dt);
    this.stunT = Math.max(0, this.stunT - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.reverseT = Math.max(0, this.reverseT - dt);
    this.aimT = Math.max(0, this.aimT - dt);
    this.multiT = Math.max(0, this.multiT - dt);
    if (this.state === 'play') this.time += dt;

    this.chains.forEach((c, i) => this.updateChain(c, i, dt));
    if (this.state === 'intro' && this.introDone.every(Boolean)) this.state = 'play';

    this.resolvePending();
    this.updateShots(dt);
    this.updatePowers(dt);
    this.updateCoins(dt);
    if (this.boss) this.updateBoss(dt);
    this.refreshColors();
    this.checkEnd(dt);
  }

  private updateChain(c: Chain, i: number, dt: number): void {
    const len = this.paths[i].length;
    const front = c.balls[0]?.s ?? 0;
    let speed = this.level.speed * CFG.speedScale * (this.opts.speedMul ?? 1);
    if (!this.introDone[i]) {
      if (front >= len * CFG.introFill) this.introDone[i] = true;
      else {
        speed = CFG.introSpeed;
        // klapání koulí při úvodním nájezdu
        const step = Math.floor(front / (D * 1.5));
        if (i === 0 && step > this.rollStep) {
          this.rollStep = step;
          this.emit({ type: 'roll', x: 0, y: 0, n: step });
        }
      }
    } else {
      const d = front / len;
      if (d > CFG.dangerFrom) {
        speed *= 1 - (1 - CFG.dangerSlow) * Math.min(1, (d - CFG.dangerFrom) / (1 - CFG.dangerFrom));
      }
      if (this.slowT > 0) speed *= CFG.slowFactor;
    }
    const merges = c.update(dt, speed, this.reverseT > 0);
    for (const m of merges) {
      const hit = c.balls.find((b) => b.id === m.frontId);
      if (hit) {
        const p = this.paths[i].posAt(hit.s);
        this.emit({ type: 'clack', x: p.x, y: p.y });
      }
      if (!m.pulled) continue;
      const k = c.balls.findIndex((b) => b.id === m.frontId);
      if (k < 0 || !c.balls[k + 1] || c.balls[k].color !== c.balls[k + 1].color) continue;
      const [a, z] = c.run(k);
      if (a <= k && z >= k + 1 && z - a >= 2) this.explode(i, a, z, ++this.comboN[i], 0);
    }
    this.spawn(i);
  }

  private spawn(i: number): void {
    if (this.full) return;
    const c = this.chains[i];
    let guard = 400;
    while (guard-- > 0) {
      const last = c.balls[c.balls.length - 1];
      if (last && last.s <= 0) break;
      const s = last ? Math.min(last.s - D, 0) : 0;
      c.balls.push(makeBall(this.spawnColor(c), s));
    }
  }

  private spawnColor(c: Chain): number {
    const n = c.balls.length;
    const a = c.balls[n - 1]?.color;
    const b = c.balls[n - 2]?.color;
    const cc = c.balls[n - 3]?.color;
    if (this.level.stones && a !== STONE && this.rng.next() < this.level.stones) return STONE;
    if (a !== undefined && a !== STONE && this.rng.next() < 0.42 && !(a === b && b === cc)) return a;
    let col = this.rng.int(this.colorCount);
    if (col === a) col = (col + 1) % this.colorCount;
    return col;
  }

  private presentColors(): number[] {
    const set = new Set<number>();
    for (const c of this.chains) for (const b of c.balls) if (b.color !== STONE) set.add(b.color);
    return [...set].sort();
  }

  private pickColor(): number {
    const p = this.presentColors();
    if (this.introDone.every(Boolean) && this.rng.next() < 0.015) return RAINBOW;
    return p.length ? this.rng.pick(p) : this.rng.int(this.colorCount);
  }

  private refreshColors(): void {
    const p = this.presentColors();
    if (!p.length) return;
    if (this.current !== RAINBOW && !p.includes(this.current)) this.current = this.rng.pick(p);
    if (this.next !== RAINBOW && !p.includes(this.next)) this.next = this.rng.pick(p);
  }

  private updateShots(dt: number): void {
    const keep: Shot[] = [];
    for (const shot of this.shots) {
      const dist = Math.hypot(shot.vx, shot.vy) * dt;
      const steps = Math.max(1, Math.ceil(dist / (D / 4)));
      let alive = true;
      for (let k = 0; k < steps && alive; k++) {
        shot.x += (shot.vx * dt) / steps;
        shot.y += (shot.vy * dt) / steps;
        alive = this.collide(shot);
      }
      if (alive && shot.x > -40 && shot.x < W + 40 && shot.y > -40 && shot.y < H + 40) keep.push(shot);
      else if (alive && shot.kind === 'ball') this.series = 0;
    }
    this.shots = keep;
  }

  /** Vrací false, když střela skončila. */
  private collide(shot: Shot): boolean {
    for (let k = this.coins.length - 1; k >= 0; k--) {
      const coin = this.coins[k];
      if (Math.hypot(coin.x - shot.x, coin.y - shot.y) < 32) {
        this.coins.splice(k, 1);
        this.addScore(500, false);
        this.emit({ type: 'coin', x: coin.x, y: coin.y, text: '+500' });
        if (shot.kind === 'ball') return false;
      }
    }
    for (let k = this.orbs.length - 1; k >= 0; k--) {
      const o = this.orbs[k];
      if (Math.hypot(o.x - shot.x, o.y - shot.y) < D * 0.8) {
        this.orbs.splice(k, 1);
        this.emit({ type: 'shield', x: o.x, y: o.y });
        if (shot.kind === 'ball') return false;
      }
    }

    let best = -1;
    let bestChain = 0;
    let bestD: number = shot.kind === 'cannon' ? D * 1.5 : D * 0.88;
    this.chains.forEach((c, ci) => {
      const path = this.paths[ci];
      for (let j = 0; j < c.balls.length; j++) {
        const b = c.balls[j];
        if (!this.visible(ci, b)) continue;
        const p = path.posAt(b.s);
        const d = Math.hypot(p.x - shot.x, p.y - shot.y);
        if (d < bestD) {
          bestD = d;
          best = j;
          bestChain = ci;
        }
      }
    });

    if (best < 0) {
      this.trackGaps(shot);
      return !this.hitBoss(shot);
    }

    const c = this.chains[bestChain];
    const b = c.balls[best];
    if (shot.kind === 'cannon') {
      this.destroy(bestChain, [b], 10);
      return true;
    }
    if (shot.kind === 'laser') {
      this.destroy(bestChain, [b], 10);
      return false;
    }
    if (shot.kind === 'pierce') {
      this.destroy(bestChain, [b], 10);
      return true;
    }
    const p = this.paths[bestChain].posAt(b.s);
    const ahead = (shot.x - p.x) * p.tx + (shot.y - p.y) * p.ty > 0;
    const wild = shot.color === RAINBOW;
    const ball = c.insert(best, ahead, wild ? (b.color === STONE ? 0 : b.color) : shot.color);
    let gapBonus = 0;
    let gapCount = 0;
    for (const size of shot.gaps.values()) {
      gapBonus += Math.round(Math.max(50, 500 - size / 2) / 10) * 10;
      gapCount++;
    }
    this.pending.push({ ball, chain: bestChain, gapBonus: gapBonus * Math.max(1, gapCount), wild });
    this.emit({ type: 'insert', x: shot.x, y: shot.y });
    return false;
  }

  private trackGaps(shot: Shot): void {
    if (shot.kind !== 'ball') return;
    this.chains.forEach((c, ci) => {
      for (let j = 0; j < c.balls.length - 1; j++) {
        if (c.touching(j)) continue;
        const front = c.balls[j];
        const back = c.balls[j + 1];
        if (shot.gaps.has(front.id)) continue;
        for (let s = Math.max(0, back.s + D); s <= front.s - D; s += D / 2) {
          const p = this.paths[ci].posAt(s);
          if (Math.hypot(p.x - shot.x, p.y - shot.y) < D * 0.6) {
            shot.gaps.set(front.id, front.s - back.s - D);
            break;
          }
        }
      }
    });
  }

  private resolvePending(): void {
    const rest: Pending[] = [];
    for (const p of this.pending) {
      const c = this.chains[p.chain];
      const i = c.balls.indexOf(p.ball);
      if (i < 0) continue;
      if (p.ball.w < 1) {
        rest.push(p);
        continue;
      }
      if (p.wild) this.chooseWildColor(c, i);
      const [a, z] = c.run(i);
      if (z - a >= 2) {
        this.series++;
        this.comboN[p.chain] = 1;
        this.explode(p.chain, a, z, 1, p.gapBonus);
      } else this.series = 0;
    }
    this.pending = rest;
  }

  private chooseWildColor(c: Chain, i: number): void {
    let best = c.balls[i].color;
    let size = 0;
    for (const j of [i - 1, i + 1]) {
      const col = c.balls[j]?.color;
      if (col === undefined || col === STONE) continue;
      c.balls[i].color = col;
      const [a, z] = c.run(i);
      if (z - a > size) {
        size = z - a;
        best = col;
      }
    }
    c.balls[i].color = best;
  }

  private explode(ci: number, a: number, z: number, combo: number, gapBonus: number): void {
    const c = this.chains[ci];
    const set = c.balls.slice(a, z + 1);
    const mid = this.paths[ci].posAt(c.balls[Math.floor((a + z) / 2)].s);
    let bonus = 0;
    if (combo > 1) {
      bonus += (combo - 1) * 100;
      c.knock += CFG.knockPerCombo * Math.min(combo, 6);
      this.wave = Math.min(CFG.waveNeed, this.wave + 2);
      this.emit({ type: 'combo', x: mid.x, y: mid.y, n: combo, text: `Kombo ×${combo}` });
    } else {
      this.wave = Math.min(CFG.waveNeed, this.wave + 0.25);
      if (this.series >= CFG.seriesFrom) {
        const s = 100 + (this.series - CFG.seriesFrom) * 10;
        bonus += s;
        this.emit({ type: 'series', x: mid.x, y: mid.y - 30, n: this.series, text: `Série ${this.series}  +${s}` });
      }
    }
    if (gapBonus) {
      bonus += gapBonus;
      this.wave = Math.min(CFG.waveNeed, this.wave + 1);
      this.emit({ type: 'gap', x: mid.x, y: mid.y + 30, text: `Průstřel +${gapBonus}` });
    }
    this.destroy(ci, set, 10, bonus);
  }

  /** Zničí perly, spustí jejich power-upy a připíše body. */
  private destroy(ci: number, set: Ball[], each: number, bonus = 0): void {
    const c = this.chains[ci];
    const path = this.paths[ci];
    const doomed = new Set(set);
    const queue = [...set];
    while (queue.length) {
      const b = queue.pop()!;
      if (!b.power) continue;
      const power = b.power;
      b.power = undefined;
      const p = path.posAt(b.s);
      const extra = this.activate(power, b, p.x, p.y);
      for (const e of extra) {
        if (!doomed.has(e.ball)) {
          doomed.add(e.ball);
          if (e.chain === ci) queue.push(e.ball);
        }
      }
    }
    let total = 0;
    this.chains.forEach((chain, k) => {
      chain.balls = chain.balls.filter((b) => {
        if (!doomed.has(b)) return true;
        const p = this.paths[k].posAt(b.s);
        if (b.s >= 0) this.emit({ type: 'match', x: p.x, y: p.y, color: b.color });
        total += each;
        return false;
      });
    });
    const mid = set[0] ? path.posAt(set[0].s) : { x: W / 2, y: H / 2 };
    const points = this.addScore(total + bonus, true);
    if (points) this.emit({ type: 'bonus', x: mid.x, y: mid.y, text: `+${points}` });
    if (this.boss && c && set.length >= 3 && bonus >= 100) this.damageBoss(1);
  }

  private activate(power: Power, ball: Ball, x: number, y: number): { ball: Ball; chain: number }[] {
    const out: { ball: Ball; chain: number }[] = [];
    const names: Record<Power, string> = {
      slow: 'Zpomalení', reverse: 'Zpětný proud', aim: 'Zaměřovač', bomb: 'Výbuch',
      lightning: 'Barevný blesk', laser: 'Paprsek', triple: 'Trojstřela', cannon: 'Dělo', multi: 'Body ×2',
    };
    this.emit({ type: 'power', x, y, text: names[power], color: ball.color });
    switch (power) {
      case 'slow': this.slowT = CFG.slowTime; break;
      case 'reverse': this.reverseT = CFG.reverseTime; break;
      case 'aim': this.aimT = CFG.aimTime; break;
      case 'multi': this.multiT = 12; break;
      case 'laser': this.laser = CFG.laserShots; break;
      case 'triple': this.triple = CFG.tripleShots; break;
      case 'cannon': this.cannon = 1; break;
      case 'bomb':
        this.chains.forEach((c, k) => {
          for (const b of c.balls) {
            const p = this.paths[k].posAt(b.s);
            if (b.s >= 0 && Math.hypot(p.x - x, p.y - y) < CFG.bombRadius) out.push({ ball: b, chain: k });
          }
        });
        break;
      case 'lightning':
        this.chains.forEach((c, k) => {
          for (const b of c.balls) if (b.color === ball.color && b.s >= 0) out.push({ ball: b, chain: k });
        });
        break;
    }
    return out;
  }

  private addScore(points: number, fills: boolean): number {
    if (this.multiT > 0) points *= 2;
    this.score += points;
    if (fills && !this.full) {
      this.progress += points;
      if (this.fill >= 1) {
        this.full = true;
        this.reverseT = Math.max(this.reverseT, 1);
        this.emit({ type: 'zuma', x: W / 2, y: H / 2, text: 'Poklad je plný!' });
      }
    }
    return points;
  }

  private updatePowers(dt: number): void {
    for (const c of this.chains) {
      for (const b of c.balls) {
        if (b.power && (b.powerT -= dt) <= 0) b.power = undefined;
      }
    }
    if (this.state !== 'play') return;
    this.powerT -= dt;
    if (this.powerT > 0) return;
    this.powerT = CFG.powerEvery;
    const pool: Power[] = ['slow', 'reverse', 'aim', 'bomb', 'bomb', 'slow', 'reverse', 'lightning', 'laser', 'triple', 'cannon'];
    if (this.opts.timeLimit) pool.push('multi', 'multi', 'multi');
    const candidates: Ball[] = [];
    this.chains.forEach((c, i) => {
      for (const b of c.balls) if (!b.power && b.color !== STONE && this.visible(i, b)) candidates.push(b);
    });
    if (!candidates.length) return;
    const b = this.rng.pick(candidates);
    b.power = this.rng.pick(pool);
    b.powerT = CFG.powerLife;
  }

  private updateCoins(dt: number): void {
    this.coins = this.coins.filter((c) => (c.t -= dt) > 0);
    if (this.state !== 'play' || this.boss) return;
    this.coinT -= dt;
    if (this.coinT > 0 || this.coins.length) return;
    this.coinT = CFG.coinEvery;
    for (let tries = 0; tries < 30; tries++) {
      const x = 100 + this.rng.next() * (W - 200);
      const y = 100 + this.rng.next() * (H - 180);
      const nearShooter = this.level.shooter.at.some((p) => Math.hypot(p[0] - x, p[1] - y) < 120);
      const nearPath = this.paths.some((p) => p.samples.some(([px, py]) => Math.hypot(px - x, py - y) < 48));
      if (!nearShooter && !nearPath) {
        this.coins.push({ x, y, t: CFG.coinLife });
        return;
      }
    }
  }

  // ---------- boss ----------

  /** Úhly středů štítů; každý kryje ±0,6 rad. */
  shieldAngles(): number[] {
    const b = this.boss;
    const n = this.level.boss?.shields ?? 0;
    return b ? Array.from({ length: n }, (_, i) => b.t * 1.1 + (i * Math.PI * 2) / n) : [];
  }

  private hitBoss(shot: Shot): boolean {
    const b = this.boss;
    const def = this.level.boss;
    if (!b || !def || Math.hypot(shot.x - b.x, shot.y - b.y) > def.r + 8) return false;
    const a = Math.atan2(shot.y - b.y, shot.x - b.x);
    const blocked = this.shieldAngles().some((s) => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) < 0.6);
    if (blocked) this.emit({ type: 'shield', x: shot.x, y: shot.y });
    else this.damageBoss(shot.kind === 'cannon' ? 3 : 1);
    return true;
  }

  private damageBoss(n: number): void {
    const b = this.boss;
    if (!b || b.hp <= 0) return;
    b.hp = Math.max(0, b.hp - n);
    b.hurt = 0.3;
    this.addScore(200 * n, false);
    this.emit({ type: 'bosshit', x: b.x, y: b.y, text: '+' + 200 * n });
  }

  private updateBoss(dt: number): void {
    const b = this.boss!;
    const def = this.level.boss!;
    b.t += dt;
    b.hurt = Math.max(0, b.hurt - dt);
    b.x = def.x + Math.sin(b.t * 0.6) * def.sway;
    if (this.state === 'play' && (b.attack -= dt) <= 0) {
      b.attack = def.attackEvery * (b.hp < def.hp / 2 ? 0.7 : 1);
      const a = Math.atan2(this.sy - b.y, this.sx - b.x);
      this.orbs.push({ x: b.x, y: b.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 });
    }
    this.orbs = this.orbs.filter((o) => {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (Math.hypot(o.x - this.sx, o.y - this.sy) < 44) {
        this.stunT = 1.8;
        this.emit({ type: 'stun', x: this.sx, y: this.sy, text: 'Au!' });
        return false;
      }
      return o.x > -50 && o.x < W + 50 && o.y > -50 && o.y < H + 50;
    });
  }

  // ---------- konec ----------

  private checkEnd(dt: number): void {
    const swallowed = this.chains.some((c, i) => c.balls.length && c.balls[0].s >= this.paths[i].length);
    if (swallowed) {
      this.state = 'dying';
      this.shots = [];
      this.pending = [];
      this.emit({ type: 'lose', x: this.sx, y: this.sy });
      return;
    }
    if (this.danger > 0.75) {
      this.dangerT -= dt;
      if (this.dangerT <= 0) {
        this.dangerT = 1.1 - this.danger * 0.6;
        this.emit({ type: 'danger', x: 0, y: 0 });
      }
    }
    if (this.opts.timeLimit && this.time >= this.opts.timeLimit) return this.win();
    if (this.boss) {
      if (this.boss.hp <= 0) this.win();
      return;
    }
    if (this.full && this.chains.every((c) => c.balls.every((b) => b.color === STONE))) {
      this.chains.forEach((c) => (c.balls = []));
      this.win();
    }
  }

  private win(): void {
    this.state = 'won';
    this.shots = [];
    this.orbs = [];
    this.emit({ type: 'win', x: W / 2, y: H / 2 });
  }

  private drain(dt: number): void {
    let left = 0;
    this.chains.forEach((c, i) => {
      const speed = Math.max(1100, this.paths[i].length / 1.6);
      for (const b of c.balls) b.s += speed * dt;
      c.balls = c.balls.filter((b) => b.s < this.paths[i].length);
      left += c.balls.filter((b) => b.s > 0).length;
    });
    if (!left) {
      this.chains.forEach((c) => (c.balls = []));
      this.state = 'lost';
    }
  }

  /** Bonus za rychlé dohrání. */
  timeBonus(): number {
    if (this.state !== 'won' || this.time > this.level.aceTime || this.boss || this.opts.timeLimit) return 0;
    return Math.round(this.level.aceTime - this.time) * 50 + 1000;
  }

  private emit(e: GameEvent): void {
    this.events.push(e);
  }
}
