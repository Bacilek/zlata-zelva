import type { GameEvent } from '../core/game';

// Všechny zvuky i hudba se skládají za běhu z oscilátorů a šumu.
let ctx: AudioContext | null = null;
let sfx: GainNode;
let music: GainNode;
let noise: AudioBuffer;
let volumes = { sound: 0.8, music: 0.5 };

export function unlockAudio(): void {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  sfx = ctx.createGain();
  music = ctx.createGain();
  sfx.connect(ctx.destination);
  music.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVolumes(volumes);
  setInterval(schedule, 60);
}

export function setVolumes(v: { sound: number; music: number }): void {
  volumes = { sound: v.sound, music: v.music };
  if (!ctx) return;
  sfx.gain.value = v.sound * 0.5;
  music.gain.value = v.music * 0.3;
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; at?: number; to?: number; out?: AudioNode } = {}): void {
  if (!ctx) return;
  const t = opts.at ?? ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(opts.vol ?? 0.4, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(opts.out ?? sfx);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hiss(dur: number, freq: number, vol: number, at?: number, out?: AudioNode): void {
  if (!ctx) return;
  const t = at ?? ctx.currentTime;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise;
  f.type = 'bandpass';
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(out ?? sfx);
  s.start(t, Math.random() * 0.5, dur);
}

const note = (n: number) => 220 * 2 ** (n / 12);
const fanfare = (notes: number[], step: number, type: OscillatorType = 'triangle') =>
  notes.forEach((n, i) => tone(note(n), 0.3, { at: ctx!.currentTime + i * step, type }));

let matchCount = 0;
let lastMatch = 0;

export function play(e: GameEvent): void {
  if (!ctx) return;
  const now = ctx.currentTime;
  switch (e.type) {
    case 'shoot': tone(520, 0.12, { to: 180, vol: 0.3 }); hiss(0.07, 1800, 0.25); break;
    case 'insert': tone(330, 0.06, { type: 'triangle', vol: 0.45 }); hiss(0.03, 2600, 0.5); break;
    case 'clack': tone(190, 0.08, { type: 'triangle', vol: 0.5, to: 120 }); hiss(0.04, 1500, 0.55); break;
    case 'roll': tone(150 + ((e.n ?? 0) % 3) * 22, 0.05, { type: 'triangle', vol: 0.25 }); hiss(0.025, 1200, 0.25); break;
    case 'swap': tone(660, 0.06, { vol: 0.2 }); tone(880, 0.06, { vol: 0.2, at: now + 0.05 }); break;
    case 'jump': tone(300, 0.2, { to: 700, vol: 0.3 }); break;
    case 'match':
      // jeden „cink“ na skupinu; v řetězci tóny stoupají
      if (now - lastMatch < 0.05) break;
      matchCount = now - lastMatch < 1.2 ? Math.min(matchCount + 1, 12) : 0;
      lastMatch = now;
      tone(note(12 + matchCount * 2), 0.18, { type: 'triangle' });
      tone(note(19 + matchCount * 2), 0.14, { vol: 0.2, at: now + 0.04 });
      hiss(0.12, 3200, 0.3);
      tone(130, 0.14, { to: 55, vol: 0.45 });
      break;
    case 'combo': fanfare([12, 16, 19, 24].map((n) => n + Math.min(e.n ?? 2, 6)), 0.05); break;
    case 'gap': fanfare([19, 26, 31], 0.06, 'sine'); break;
    case 'series': fanfare([24, 28], 0.07); break;
    case 'coin': fanfare([31, 36], 0.07, 'square'); break;
    case 'power': tone(200, 0.35, { to: 900, type: 'sawtooth', vol: 0.18 }); hiss(0.25, 900, 0.3); break;
    case 'wave': tone(90, 0.8, { to: 420, type: 'sawtooth', vol: 0.25 }); hiss(0.8, 500, 0.4); break;
    case 'zuma': fanfare([12, 16, 19, 24, 28, 31], 0.09); break;
    case 'win': fanfare([12, 19, 16, 24, 31, 36], 0.13); break;
    case 'lose': tone(300, 1.4, { to: 45, type: 'sawtooth', vol: 0.3 }); break;
    case 'danger': tone(70, 0.16, { vol: 0.8 }); tone(64, 0.16, { vol: 0.6, at: now + 0.18 }); break;
    case 'bosshit': tone(160, 0.25, { to: 60, type: 'square', vol: 0.3 }); hiss(0.2, 700, 0.4); break;
    case 'shield': tone(1400, 0.12, { to: 900, vol: 0.2 }); break;
    case 'stun': tone(220, 0.5, { to: 80, type: 'square', vol: 0.25 }); break;
  }
}

// ---------- hudba ----------

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const ROOTS = [3, 1, 0, -2, -4, -5];
let zone = -1;
let beat = 0;
let nextTime = 0;

/** -1 hudbu vypne. */
export function setMusic(z: number): void {
  zone = z;
}

function schedule(): void {
  if (!ctx || zone < 0 || ctx.state !== 'running') return;
  const step = 60 / (116 + zone * 5) / 2;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.25) {
    const bar = Math.floor(beat / 16) % 4;
    const i = beat % 16;
    const root = ROOTS[zone] + [0, 5, -3, 7][bar];
    // marimba: opakující se motiv, mění se po taktech
    const motif = [0, -1, 2, 4, -1, 3, 2, -1, 5, -1, 4, 2, -1, 1, 3, -1];
    const m = motif[(i + bar * (zone + 1)) % 16];
    if (m >= 0) {
      tone(note(root + SCALE[m] + 12), 0.35, { at: nextTime, vol: 0.28, out: music });
      tone(note(root + SCALE[m] + 24), 0.08, { at: nextTime, vol: 0.08, out: music });
    }
    if (i % 8 === 0) tone(note(root - 12), step * 7, { at: nextTime, type: 'triangle', vol: 0.3, out: music });
    // bubny, dřívka a chřestidlo
    if (i % 2 === 1) hiss(0.04, 6500, i % 4 === 3 ? 0.14 : 0.08, nextTime, music);
    if ([0, 3, 6, 8, 11].includes(i)) tone(120, 0.2, { at: nextTime, to: 52, vol: i % 8 === 0 ? 0.6 : 0.35, out: music });
    if ([2, 7, 10, 13, 14].includes(i)) tone(i % 2 ? 250 : 200, 0.12, { at: nextTime, to: 140, type: 'triangle', vol: 0.25, out: music });
    if (i === 4 || i === 12) tone(820, 0.05, { at: nextTime, vol: 0.18, out: music });
    nextTime += step;
    beat++;
  }
}
