import { describe, it, expect } from 'vitest';
import { Game } from '../src/core/game';
import { makeBall } from '../src/core/chain';
import { CFG, STEP } from '../src/core/config';
import type { LevelDef } from '../src/core/level';

const level: LevelDef = {
  id: 't', name: 't', zone: 0,
  paths: [{ points: [[0, 100], [600, 100], [1200, 100]] }],
  shooter: { type: 'fixed', at: [[600, 500]] },
  colors: 4, speed: 20, target: 1000, aceTime: 60,
};
const step = (g: Game, sec: number) => {
  for (let t = 0; t < sec; t += STEP) g.update(STEP);
};
function setup(colors: number[], seed = 1): Game {
  const g = new Game(level, { seed });
  step(g, 2);
  g.chains[0].balls = colors.map((c, i) => makeBall(c, 700 - i * CFG.ballD));
  g.full = true;
  return g;
}
/** Vystřelí kolmo vzhůru na místo perly. */
function shootAt(g: Game, s: number, color: number) {
  const p = g.paths[0].posAt(s);
  g.current = color;
  g.aim(p.x, p.y);
  g.fire();
}

describe('hra', () => {
  it('intro skončí a řetěz je na dráze', () => {
    const g = new Game(level, { seed: 1 });
    step(g, 3);
    expect(g.state).toBe('play');
    expect(g.chains[0].balls[0].s).toBeGreaterThan(g.paths[0].length * CFG.introFill - 1);
  });

  it('trojice zmizí a připíše body', () => {
    const g = setup([0, 1, 1, 2]);
    shootAt(g, 700 - CFG.ballD * 1.5, 1);
    step(g, 0.8);
    expect(g.chains[0].balls.map((b) => b.color)).toEqual([0, 2]);
    expect(g.score).toBe(30);
  });

  it('přitažení po výbuchu udělá kombo', () => {
    const g = setup([3, 0, 0, 1, 1, 0, 2]);
    shootAt(g, 700 - CFG.ballD * 3.5, 1);
    step(g, 2);
    expect(g.chains[0].balls.map((b) => b.color)).toEqual([3, 2]);
    expect(g.score).toBe(30 + 30 + 100);
  });

  it('prázdná dráha s plným ukazatelem je výhra', () => {
    const g = setup([1, 1]);
    shootAt(g, 700, 1);
    step(g, 0.8);
    expect(g.state).toBe('won');
  });

  it('řetěz v propasti znamená prohru', () => {
    const g = setup([0, 1]);
    g.chains[0].balls[0].s = g.paths[0].length;
    g.chains[0].balls[1].s = g.paths[0].length - CFG.ballD;
    step(g, 3);
    expect(g.state).toBe('lost');
  });

  it('stejné semínko dá stejný průběh', () => {
    const play = () => {
      const g = new Game(level, { seed: 7 });
      step(g, 5);
      return g.chains[0].balls.map((b) => b.color).join('');
    };
    expect(play()).toBe(play());
  });
});
