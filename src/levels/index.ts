import type { LevelDef, BossDef, ShooterType } from '../core/level';
import type { PathDef, Pt } from '../core/path';
import { spiral, snake, free, mirrorX, mirrorY, tunnelCrossings } from './shapes';

export interface Zone {
  name: string;
  ground: [string, string];
  stone: string;
  leaf: string[];
  flower: string;
}

export const ZONES: Zone[] = [
  { name: 'Mechové nádvoří', ground: ['#6d7a3f', '#2b3a1c'], stone: '#c2b48c', leaf: ['#3f8f3a', '#63ab3c', '#2c6b34'], flower: '#ff6f59' },
  { name: 'Liánová stezka', ground: ['#4d7a4a', '#14321f'], stone: '#b3ad86', leaf: ['#2f8a52', '#7cb53f', '#1d6140'], flower: '#ffd23f' },
  { name: 'Zatopená svatyně', ground: ['#3f7d78', '#10343a'], stone: '#b9c0ac', leaf: ['#2f9a7a', '#59b58a', '#1f6b60'], flower: '#f6f1ff' },
  { name: 'Jeskyně idolů', ground: ['#5c5378', '#1f1a30'], stone: '#a9a0b8', leaf: ['#4d7d6a', '#6b5f9a', '#3a5f66'], flower: '#c99bff' },
  { name: 'Sopečný chrám', ground: ['#7a4632', '#27110c'], stone: '#a88a74', leaf: ['#8a6a24', '#a34a24', '#5c5a22'], flower: '#ff8a2a' },
  { name: 'Zlatý vrchol', ground: ['#8a7438', '#2e230d'], stone: '#d9c382', leaf: ['#4f8f3a', '#c2a02c', '#2f6b3a'], flower: '#fff0a0' },
];

interface Layout {
  name: string;
  paths: PathDef[];
  type: ShooterType;
  at: Pt[];
}

const fixed = (name: string, at: Pt, ...paths: PathDef[]): Layout => ({ name, paths, type: 'fixed', at: [at] });

// Deset základních rozložení; oblasti je střídají zrcadlené a upravené.
const layouts: ((v: number) => Layout)[] = [
  (v) => fixed('Had', [640, 390], spiral(640, 385, 560 - v * 6, 300, 0.45, 1.7, Math.PI, 1)),
  (v) => fixed('Stezka', [640, 610], snake([105, 205 + v * 2, 305 + v * 4], 130, 1140, 12 + v * 3)),
  (v) =>
    fixed('Podkova', [640, 385], free([
      [-60, 660], [150, 630], [110, 380], [150, 150 - v * 3], [400, 95], [640, 90], [880, 95], [1130, 150 - v * 3],
      [1170, 390], [1130, 640], [920, 660], [870, 500], [930, 290], [780, 210], [640, 200], [500, 210], [360, 290], [390, 480], [430, 600],
    ])),
  (v) => ({
    name: 'Dva oltáře',
    type: 'dual',
    at: [[400, 390], [880, 390]],
    paths: [free([
      [-60, 110], [200, 100], [520, 130], [640, 260 + v * 4], [760, 130], [1080, 100], [1185, 250], [1180, 520],
      [1040, 650], [760, 620], [640, 500 - v * 4], [520, 620], [240, 650], [105, 520], [100, 360], [150, 240], [250, 220],
    ])],
  }),
  (v) => ({
    name: 'Posuvná stezka',
    type: 'slideX',
    at: [[120, 660], [1160, 660]],
    paths: [snake([100, 190 + v * 2, 280 + v * 4, 370 + v * 6], 150, 1120, v * 4)],
  }),
  (v) =>
    fixed('Dvě řeky', [640, 390],
      free([[-60, 130], [220, 90], [640, 130 + v * 5], [1060, 90], [1180, 210], [1100, 300], [900, 250], [640, 260], [430, 250]]),
      free([[1340, 650], [1060, 690], [640, 650 - v * 5], [220, 690], [100, 570], [180, 480], [380, 530], [640, 520], [850, 530]]),
    ),
  (v) =>
    fixed('Osmička', [1140, 390], tunnelCrossings(free([
      [-60, 390], [100, 250 - v * 4], [260, 110], [460, 170], [620, 390], [780, 610], [960, 620], [1010, 390],
      [960, 160], [780, 170], [620, 390], [460, 610], [260, 660], [130, 560 + v * 3], [180, 420], [330, 390],
    ]))),
  (v) => ({
    name: 'Vodopád',
    type: 'slideY',
    at: [[1190, 130], [1190, 650]],
    paths: [free([
      [-60, 90], [250, 100], [820 + v * 10, 120], [940, 210], [820, 290], [260, 280], [150, 380], [260, 470],
      [820 + v * 10, 460], [950, 560], [830, 660], [400, 650], [200, 620],
    ])],
  }),
  (v) => fixed('Vír', [640, 385], spiral(640, 385, 590, 310 + v, 0.36 + v * 0.01, 2.05, -Math.PI / 2, -1)),
  (v) =>
    fixed('Brána', [640, 385], {
      ...free([
        [-60, 690], [130, 660], [110, 130], [200, 90], [1090, 90], [1170, 170], [1170, 600], [1090, 665], [330 + v * 8, 665],
        [255, 590], [260, 260], [340, 200], [940, 200], [1010, 270], [1010, 500], [930, 560], [520, 560],
      ]),
      tunnels: [[0.27 + v * 0.01, 0.36 + v * 0.01]],
    }),
];

// Pořadí rozložení v každé oblasti (10 levelů).
const ORDER = [
  [0, 1, 2, 9, 4, 0, 1, 3, 2, 8],
  [2, 0, 6, 1, 7, 3, 9, 4, 5, 8],
  [3, 9, 1, 5, 0, 6, 4, 2, 7, 8],
  [6, 4, 8, 3, 2, 7, 5, 9, 1, 0],
  [5, 7, 3, 6, 9, 4, 8, 1, 2, 0],
  [8, 5, 6, 7, 3, 9, 4, 2, 0, 8],
];

const SUFFIX = ['u brány', 'za úsvitu', 'mezi liánami', 'u studny', 'v dešti', 'v šeru', 'u ruin', 'na nádvoří', 'v podzemí', 'před chrámem'];

function make(zone: number, i: number): LevelDef {
  const n = zone * 10 + i;
  const which = ORDER[zone][i];
  const base = layouts[which](zone);
  let paths = base.paths;
  let at = base.at;
  const flipX = (zone + i) % 3 === 1 || zone % 2 === 1;
  const flipY = base.type === 'fixed' && which !== 1 && (i + zone) % 4 === 2;
  if (flipX) {
    paths = paths.map(mirrorX);
    at = at.map(([x, y]) => [1280 - x, y] as Pt);
    if (base.type === 'slideX' || base.type === 'dual') at = [...at].sort((a, b) => a[0] - b[0]);
  }
  if (flipY) {
    paths = paths.map(mirrorY);
    at = at.map(([x, y]) => [x, 760 - y] as Pt);
  }
  const colors = Math.min(6, zone < 1 ? (i < 2 ? 3 : 4) : zone < 3 ? (i < 5 ? 4 : 5) : zone < 5 ? 5 : i < 5 ? 5 : 6);
  const two = paths.length > 1;
  const target = Math.round((900 + n * 22) / 50) * 50;
  return {
    id: `${zone + 1}-${i + 1}`,
    name: `${base.name} ${SUFFIX[(i + zone * 3) % SUFFIX.length]}`,
    zone,
    paths,
    shooter: { type: base.type, at },
    colors,
    speed: (16 + zone * 2.6 + i * 0.55) * (two ? 0.72 : 1),
    target,
    aceTime: Math.round(target / 16),
    stones: zone >= 3 && i % 3 === 2 ? 0.025 : undefined,
  };
}

const BOSSES: [string, number, number, number][] = [
  // jméno, životy, štíty, rozkyv
  ['Maska mechu', 14, 0, 220],
  ['Maska lián', 17, 1, 300],
  ['Maska deště', 20, 2, 260],
  ['Maska jeskyně', 23, 2, 330],
  ['Maska ohně', 26, 3, 340],
  ['Zlatý strážce', 30, 3, 380],
];

function bossLevel(zone: number): LevelDef {
  const [name, hp, shields, sway] = BOSSES[zone];
  const boss: BossDef = { kind: zone, name, x: 640, y: 150, r: 62, hp, sway, shields, attackEvery: 4.6 - zone * 0.35 };
  const path = free([
    [-60, 300], [140, 270], [130, 560], [250, 665], [640, 680], [1030, 665], [1150, 560], [1140, 330], [1010, 300],
    [940, 420], [930, 560], [780, 590], [500, 590], [360, 560], [350, 420], [430, 380],
  ]);
  return {
    id: `${zone + 1}-boss`,
    name,
    zone,
    paths: [zone % 2 ? mirrorX(path) : path],
    shooter: { type: 'fixed', at: [[640, 440]] },
    colors: Math.min(6, 4 + Math.floor(zone / 2)),
    speed: 15 + zone * 2,
    target: 1,
    aceTime: 0,
    boss,
  };
}

/** 6 oblastí po 10 levelech a bossovi. */
export const LEVELS: LevelDef[] = ZONES.flatMap((_, z) => [...Array.from({ length: 10 }, (_, i) => make(z, i)), bossLevel(z)]);

/** Deset těžkých levelů pro Železnou želvu. */
export const IRON: LevelDef[] = Array.from({ length: 10 }, (_, i) => {
  const src = make(2 + (i % 4), (i * 3 + 4) % 10);
  return { ...src, id: `Z-${i + 1}`, name: `Zkouška ${i + 1}`, colors: Math.min(6, src.colors + (i > 8 ? 1 : 0)), speed: src.speed * (1.05 + i * 0.01), target: 1100 + i * 90, aceTime: 90 + i * 8 };
});
