import { Game, RAINBOW } from '../src/core/game';
import { CFG, STEP } from '../src/core/config';
import { STONE } from '../src/core/chain';

const D = CFG.ballD;

interface Target { x: number; y: number; value: number; pos: number }

/** Volá se před střelbou: je mezi želvou a cílem jiná perla? */
function clearShot(g: Game, sx: number, sy: number, tx: number, ty: number, chain: number, index: number): boolean {
  const len = Math.hypot(tx - sx, ty - sy);
  const dx = (tx - sx) / len;
  const dy = (ty - sy) / len;
  for (let d = 50; d < len - D * 0.6; d += 9) {
    const x = sx + dx * d;
    const y = sy + dy * d;
    for (let c = 0; c < g.chains.length; c++) {
      const balls = g.chains[c].balls;
      for (let i = 0; i < balls.length; i++) {
        if (c === chain && Math.abs(i - index) <= 1) continue;
        const b = balls[i];
        if (!g.visible(c, b)) continue;
        const p = g.paths[c].posAt(b.s);
        if (Math.hypot(p.x - x, p.y - y) < D * 0.85) return false;
      }
    }
  }
  return true;
}

/** Postaví střelce tak, aby mohl mířit na cíl. */
function origin(g: Game, x: number, y: number, pos: number): [number, number] {
  const { type, at } = g.level.shooter;
  if (type === 'slideX') return [Math.max(at[0][0], Math.min(at[1][0], x)), at[0][1]];
  if (type === 'slideY') return [at[0][0], Math.max(at[0][1], Math.min(at[1][1], y))];
  return at[pos];
}

function best(g: Game, color: number): Target | null {
  let out: Target | null = null;
  const positions = g.level.shooter.type === 'dual' ? [0, 1] : [0];
  g.chains.forEach((c, ci) => {
    const len = g.paths[ci].length;
    for (let i = 0; i < c.balls.length; i++) {
      const b = c.balls[i];
      if (!g.visible(ci, b) || b.color === STONE || (b.color !== color && color !== RAINBOW)) continue;
      const [a, z] = c.run(i);
      const size = z - a + 1;
      // trojice hned > příprava dvojice; blíž propasti je naléhavější
      const value = (size >= 2 ? 100 + size * 10 : 10) + (b.s / len) * 60 + (b.power ? 30 : 0);
      if (out && value <= out.value) continue;
      const p = g.paths[ci].posAt(b.s);
      for (const pos of positions) {
        const [ox, oy] = origin(g, p.x, p.y, pos);
        if (clearShot(g, ox, oy, p.x, p.y, ci, i)) {
          out = { x: p.x, y: p.y, value, pos };
          break;
        }
      }
    }
  });
  return out;
}

/** Jeden tah průměrného hráče. */
export function botMove(g: Game): void {
  g.useWave();
  let target = best(g, g.current);
  const other = best(g, g.next);
  if (other && (!target || other.value > target.value + 20)) {
    g.swap();
    target = other;
  }
  // boss: když není nic naléhavého, pálí po něm
  if (g.boss && (!target || target.value < 110)) {
    g.aim(g.boss.x, g.boss.y);
    g.fire();
    return;
  }
  const orb = g.orbs[0];
  if (orb) {
    g.aim(orb.x, orb.y);
    g.fire();
    return;
  }
  if (!target) {
    // nic k trefení: zahodit perlu na začátek řetězu
    const balls = g.chains[0].balls;
    const i = balls.findIndex((b, k) => k > balls.length / 2 && g.visible(0, b));
    const p = g.paths[0].posAt(balls[i]?.s ?? 0);
    g.aim(p.x, p.y);
    g.fire();
    return;
  }
  if (g.level.shooter.type === 'dual' && target.pos !== g.pos) g.click(...g.level.shooter.at[target.pos]);
  g.aim(target.x, target.y);
  g.fire();
}

export function botPlay(g: Game, shotEvery = 0.85, maxSeconds = 600): { state: string; time: number } {
  let wait = 0;
  for (let t = 0; t < maxSeconds && g.state !== 'won' && g.state !== 'lost'; t += STEP) {
    wait -= STEP;
    if (g.state === 'play' && wait <= 0 && !g.shots.length) {
      botMove(g);
      wait = shotEvery;
    }
    g.update(STEP);
    g.events.length = 0;
  }
  return { state: g.state, time: Math.round(g.time) };
}
