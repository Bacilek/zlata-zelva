declare const process: { env: Record<string, string | undefined>; stdout: { write(s: string): void } };
import { it } from 'vitest';
import { LEVELS, IRON } from '../src/levels';
import { Game } from '../src/core/game';
import { botPlay } from './bot';

// npm run balance: kolik ze 3 pokusů bot vyhraje a za jak dlouho
it('obtížnost', { timeout: 600_000 }, () => {
  const rows = [...LEVELS, ...IRON].map((level) => {
    const runs = [1, 2, 3].map((seed) => botPlay(new Game(level, { seed }), Number(process.env.BOT_DELAY ?? 0.85)));
    const wins = runs.filter((r) => r.state === 'won').length;
    const time = Math.round(runs.reduce((a, r) => a + r.time, 0) / 3);
    return `${level.id.padEnd(7)} ${wins}/3  ${time}s  len ${level.paths.length}× ${level.shooter.type}${runs.some((r) => !['won', 'lost'].includes(r.state)) ? '  ZASEKLÉ' : ''}`;
  });
  process.stdout.write(rows.join('\n') + '\n');
});
