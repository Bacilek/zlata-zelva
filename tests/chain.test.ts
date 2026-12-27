import { describe, it, expect } from 'vitest';
import { Chain, makeBall, STONE } from '../src/core/chain';
import { CFG } from '../src/core/config';

const D = CFG.ballD;
const dt = 1 / 120;
function chain(colors: number[], front = 500): Chain {
  const c = new Chain();
  c.balls = colors.map((col, i) => makeBall(col, front - i * D));
  return c;
}
const run = (c: Chain, sec: number, speed = 50, reverse = false) => {
  const merges = [];
  for (let t = 0; t < sec; t += dt) merges.push(...c.update(dt, speed, reverse));
  return merges;
};

describe('řetěz', () => {
  it('celý souvislý řetěz se pohybuje dopředu', () => {
    const c = chain([0, 1, 2]);
    run(c, 1);
    expect(c.balls[0].s).toBeCloseTo(550, 0);
    expect(c.balls[2].s).toBeCloseTo(550 - 2 * D, 0);
  });

  it('přední úsek za mezerou stojí, dokud ho nedožene zadní', () => {
    const c = chain([0, 1, 2]);
    c.balls[0].s += 100;
    run(c, 1);
    expect(c.balls[0].s).toBeCloseTo(600, 0);
    run(c, 2);
    expect(c.balls[0].s).toBeGreaterThan(600);
    expect(c.touching(0)).toBe(true);
  });

  it('stejné barvy přes mezeru přitáhnou přední úsek zpět', () => {
    const c = chain([0, 1, 1, 2]);
    c.balls[0].s += 150;
    c.balls[1].s += 150;
    const merges = run(c, 1, 0);
    expect(merges.some((m) => m.pulled)).toBe(true);
    expect(c.balls[1].s - c.balls[2].s).toBeCloseTo(D, 1);
  });

  it('vložená perla roztlačí sousedy bez překryvu', () => {
    for (const ahead of [true, false]) {
      const c = chain([0, 1, 2, 3]);
      c.insert(1, ahead, 4);
      run(c, 0.3, 0);
      for (let i = 0; i < c.balls.length - 1; i++) expect(c.balls[i].s - c.balls[i + 1].s).toBeCloseTo(D, 1);
      expect(c.balls.findIndex((b) => b.color === 4)).toBe(ahead ? 1 : 2);
    }
  });

  it('kamenné perly netvoří trojici', () => {
    const c = chain([STONE, STONE, STONE]);
    expect(c.run(1)).toEqual([1, 1]);
  });

  it('zpětný chod vrací všechno', () => {
    const c = chain([0, 1]);
    run(c, 1, 50, true);
    expect(c.balls[0].s).toBeCloseTo(500 - CFG.reverseSpeed, -1);
  });
});
