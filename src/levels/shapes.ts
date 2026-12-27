import type { PathDef, Pt } from '../core/path';
import { Path } from '../core/path';

/** Eliptická spirála dovnitř, s nájezdem z okraje obrazovky. */
export function spiral(cx: number, cy: number, rx: number, ry: number, shrink: number, turns: number, start: number, dir: 1 | -1): PathDef {
  const pts: Pt[] = [];
  const n = Math.round(turns * 10);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = start + dir * t * turns * Math.PI * 2;
    const k = 1 - (1 - shrink) * t;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  // nájezd proti směru tečny
  const [x0, y0] = pts[0];
  const tx = x0 - pts[1][0];
  const ty = y0 - pts[1][1];
  const l = Math.hypot(tx, ty);
  pts.unshift([x0 + (tx / l) * 260, y0 + (ty / l) * 260]);
  return { points: pts };
}

/** Hady: vodorovné řady propojené oblouky, začíná za levým okrajem. */
export function snake(rows: number[], left: number, right: number, wobble = 0): PathDef {
  const pts: Pt[] = [[-60, rows[0]]];
  rows.forEach((y, r) => {
    const ltr = r % 2 === 0;
    const from = ltr ? left : right;
    const to = ltr ? right : left;
    for (let i = r === 0 ? 0 : 1; i <= 4; i++) {
      const edge = i === 0 || i === 4;
      pts.push([from + ((to - from) * i) / 4, y + (edge ? 0 : (i % 2 ? wobble : -wobble))]);
    }
    if (r < rows.length - 1) {
      const next = rows[r + 1];
      const out = ltr ? 1 : -1;
      pts.push([to + out * Math.abs(next - y) * 0.45, (y + next) / 2]);
      pts.push([to, next]);
    }
  });
  return { points: dedupe(pts) };
}

function dedupe(pts: Pt[]): Pt[] {
  return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1);
}

export function free(points: Pt[], tunnels?: [number, number][]): PathDef {
  return { points, tunnels };
}

export function mirrorX(p: PathDef): PathDef {
  return { points: p.points.map(([x, y]) => [1280 - x, y] as Pt), tunnels: p.tunnels };
}

export function mirrorY(p: PathDef): PathDef {
  return { points: p.points.map(([x, y]) => [x, 760 - y] as Pt), tunnels: p.tunnels };
}

/** Tunel přes místa, kde dráha kříží sama sebe (spodní větev = pozdější). */
export function tunnelCrossings(def: PathDef): PathDef {
  const path = new Path({ points: def.points });
  const S = path.samples;
  const hits: number[] = [];
  for (let i = 0; i < S.length; i += 2) {
    for (let j = i + 40; j < S.length; j += 2) {
      if (Math.hypot(S[i][0] - S[j][0], S[i][1] - S[j][1]) < 8) {
        hits.push(i / (S.length - 1));
        break;
      }
    }
  }
  const half = 48 / path.length;
  const tunnels: [number, number][] = [];
  for (const h of hits) {
    const last = tunnels[tunnels.length - 1];
    if (last && h - half <= last[1]) last[1] = h + half;
    else tunnels.push([h - half, h + half]);
  }
  return { points: def.points, tunnels };
}
