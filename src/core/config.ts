// Všechny hodnoty jsou odhad a ladí se hraním (viz docs/MECHANIKY.md).
export const W = 1280;
export const H = 720;
export const STEP = 1 / 120;

export const CFG = {
  ballD: 36,
  introSpeed: 480,
  introFill: 0.3,
  dangerFrom: 0.68,
  dangerSlow: 0.55,
  pullAccel: 1400,
  pullMax: 620,
  growTime: 0.11,
  knockPerCombo: 16,
  knockSpeed: 90,
  shotSpeed: 1050,
  fastShotSpeed: 1900,
  reload: 0.16,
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
