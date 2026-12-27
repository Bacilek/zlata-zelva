import type { PathDef, Pt } from './path';

export type ShooterType = 'fixed' | 'dual' | 'slideX' | 'slideY';

export interface BossDef {
  kind: number;
  name: string;
  x: number;
  y: number;
  r: number;
  hp: number;
  /** Vodorovný rozkyv v px. */
  sway: number;
  /** Počet otáčivých štítů. */
  shields: number;
  /** Sekundy mezi útoky. */
  attackEvery: number;
}

export interface LevelDef {
  id: string;
  name: string;
  zone: number;
  paths: PathDef[];
  shooter: { type: ShooterType; at: Pt[] };
  colors: number;
  speed: number;
  /** Body potřebné k naplnění ukazatele cíle. */
  target: number;
  aceTime: number;
  stones?: number;
  boss?: BossDef;
}
