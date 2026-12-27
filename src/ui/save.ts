export interface Settings {
  music: number;
  sound: number;
  calm: boolean;
}

export interface Save {
  v: 1;
  /** Kolik levelů dobrodružství je odemčeno (index posledního). */
  unlocked: number;
  best: Record<string, { score: number; time: number }>;
  finished: boolean;
  run: { level: number; lives: number; score: number } | null;
  settings: Settings;
}

const KEY = 'zlata-zelva';

export const fresh = (): Save => ({ v: 1, unlocked: 0, best: {}, finished: false, run: null, settings: { music: 0.5, sound: 0.8, calm: false } });

function parse(text: string): Save | null {
  try {
    const s = JSON.parse(text);
    if (s?.v !== 1) return null;
    const base = fresh();
    return { ...base, ...s, settings: { ...base.settings, ...s.settings } };
  } catch {
    return null;
  }
}

export function load(): Save {
  try {
    return parse(localStorage.getItem(KEY) ?? '') ?? fresh();
  } catch {
    return fresh();
  }
}

export function store(s: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // soukromé okno: hraje se dál, jen bez uložení
  }
}

export const exportCode = (s: Save): string => btoa(unescape(encodeURIComponent(JSON.stringify(s))));

export function importCode(code: string): Save | null {
  try {
    return parse(decodeURIComponent(escape(atob(code.trim()))));
  } catch {
    return null;
  }
}
