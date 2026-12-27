import { describe, it, expect } from 'vitest';
import { LEVELS, IRON } from '../src/levels';
import { Path } from '../src/core/path';

describe.each([...LEVELS, ...IRON])('level $id $name', (level) => {
  const paths = level.paths.map((p) => new Path(p));

  it('dráha se nepřibližuje ke střelci', () => {
    const { type, at } = level.shooter;
    for (const p of paths) {
      for (const [x, y] of p.samples) {
        let d: number;
        if (type === 'slideX') d = Math.abs(y - at[0][1]);
        else if (type === 'slideY') d = Math.abs(x - at[0][0]);
        else d = Math.min(...at.map(([ax, ay]) => Math.hypot(ax - x, ay - y)));
        expect(d).toBeGreaterThan(75);
      }
    }
  });

  it('propast je celá na obrazovce', () => {
    for (const p of paths) {
      const end = p.posAt(p.length);
      expect(end.x).toBeGreaterThan(45);
      expect(end.x).toBeLessThan(1235);
      expect(end.y).toBeGreaterThan(90);
      expect(end.y).toBeLessThan(680);
    }
  });

  it('viditelné úseky se nepřekrývají', () => {
    const pts: { x: number; y: number; s: number; k: number }[] = [];
    paths.forEach((p, k) => {
      for (let s = 0; s <= p.length; s += 12) {
        const { x, y } = p.posAt(s);
        if (!p.inTunnel(s) && x > 0 && x < 1280 && y > 0 && y < 720) pts.push({ x, y, s, k });
      }
    });
    let bad = '';
    for (let i = 0; i < pts.length && !bad; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        if (a.k === b.k && Math.abs(a.s - b.s) < 120) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 32) {
          bad = `${Math.round(a.x)},${Math.round(a.y)} (s=${Math.round(a.s)} a ${Math.round(b.s)}, délka ${Math.round(paths[a.k].length)})`;
          break;
        }
      }
    }
    expect(bad).toBe('');
  });
});
