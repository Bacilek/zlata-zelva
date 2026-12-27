// Všechny hodnoty jsou odhad a ladí se hraním (viz docs/MECHANIKY.md).
export const W = 1280;
export const H = 720;
export const STEP = 1 / 120;

export const CFG = {
  ballD: 36,
  introSpeed: 720,
  /** Násobek rychlosti řetězu ve všech levelech. */
  speedScale: 1.1,
  introFill: 0.3,
  dangerFrom: 0.68,
  dangerSlow: 0.55,
  pullAccel: 2600,
  pullMax: 1000,
  growTime: 0.08,
  knockPerCombo: 20,
  knockSpeed: 180,
  shotSpeed: 1500,
  fastShotSpeed: 2400,
  reload: 0.12,
  powerEvery: 6,
  powerLife: 16,
  slowTime: 8,
  slowFactor: 0.3,
  reverseTime: 2.6,
  reverseSpeed: 75,
  aimTime: 14,
  bombRadius: 100,
  laserShots: 4,
  tripleShots: 3,
  extraLifeEvery: 50000,
  seriesFrom: 5,
  coinEvery: 14,
  coinLife: 8,
  waveNeed: 8,
} as const;
