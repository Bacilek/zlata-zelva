import { W, H, STEP, CFG } from '../core/config';
import { Game, type Options } from '../core/game';
import type { LevelDef } from '../core/level';
import { LEVELS, IRON, ZONES } from '../levels';
import { Renderer } from '../render/renderer';
import { drawTurtle } from '../render/characters';
import { drawBall } from '../render/sprites';
import { makeBackground } from '../render/scenery';
import { play, setMusic, setVolumes, unlockAudio } from '../audio/audio';
import { button, el } from './dom';
import { load, store, exportCode, importCode, fresh, type Save } from './save';

type Mode = 'adventure' | 'challenge' | 'iron' | 'heroic' | 'rush' | 'endless';

const PER_ZONE = 11;
const BOSS_INDEXES = ZONES.map((_, z) => z * PER_ZONE + 10);
const fmt = (n: number) => n.toLocaleString('cs-CZ');
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Bodové mety výzvy: jedna, dvě a tři hvězdy. */
const goals = (level: LevelDef) => [1, 1.6, 2.3].map((k) => Math.round((k * (1800 + level.zone * 300)) / 100) * 100);
const stars = (level: LevelDef, score: number) => '★'.repeat(goals(level).filter((g) => score >= g).length);

interface Run {
  mode: Mode;
  /** Součet času v Souboji strážců. */
  time?: number;
  level: number;
  lives: number;
  score: number;
}

export class App {
  save: Save = load();
  game: Game | null = null;
  run: Run | null = null;
  private renderer: Renderer | null = null;
  private g: CanvasRenderingContext2D;
  private paused = false;
  private ended = false;
  private last = 0;
  private acc = 0;
  private backdrop: HTMLCanvasElement | null = null;
  private stage: HTMLElement;

  constructor(private cv: HTMLCanvasElement, private ui: HTMLElement) {
    this.g = cv.getContext('2d')!;
    this.stage = el('div', { id: 'stage' });
    cv.before(this.stage);
    this.stage.append(cv, ui);
    setVolumes(this.save.settings);
    addEventListener('resize', () => this.resize());
    this.resize();
    this.bindInput();
    requestAnimationFrame((t) => this.frame(t));
  }

  private resize(): void {
    const k = Math.min(innerWidth / W, innerHeight / H);
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.stage.style.width = `${W * k}px`;
    this.stage.style.height = `${H * k}px`;
    this.stage.style.setProperty('--u', `${k}px`);
    this.cv.width = Math.round(W * k * dpr);
    this.cv.height = Math.round(H * k * dpr);
    this.g.setTransform(this.cv.width / W, 0, 0, this.cv.height / H, 0, 0);
  }

  private bindInput(): void {
    const at = (e: MouseEvent): [number, number] => {
      const r = this.cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    const live = () => (this.game && !this.paused && !this.ended ? this.game : null);
    addEventListener('mousemove', (e) => live()?.aim(...at(e)));
    this.cv.addEventListener('mousedown', (e) => {
      unlockAudio();
      const game = live();
      if (!game) return;
      if (e.button === 0) game.click(...at(e));
      else if (e.button === 2) game.swap();
      else if (e.button === 1) game.useWave();
      e.preventDefault();
    });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('pointerdown', () => unlockAudio());
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.paused) this.resume();
        else this.pause();
        return;
      }
      const game = live();
      if (!game) return;
      if (e.code === 'Space') {
        e.preventDefault();
        game.swap();
      }
      if (e.code === 'KeyQ' || e.code === 'KeyW') game.useWave();
    });
    addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => document.hidden && this.pause());
  }

  private frame(t: number): void {
    const dt = Math.min(0.1, (t - this.last) / 1000 || 0);
    this.last = t;
    const game = this.game;
    if (game && this.renderer && this.run) {
      if (!this.paused && !this.ended) {
        this.acc += dt;
        while (this.acc >= STEP) {
          game.update(STEP);
          this.acc -= STEP;
        }
      }
      for (const e of game.events) {
        this.renderer.handle(e);
        play(e);
      }
      game.events.length = 0;
      this.renderer.draw(this.paused ? 0 : dt, this.hud());
      if (!this.ended && (game.state === 'won' || game.state === 'lost')) {
        this.ended = true;
        setTimeout(() => this.game === game && this.finish(), 900);
      }
    } else this.drawMenuBackdrop(t / 1000);
    requestAnimationFrame((n) => this.frame(n));
  }

  private hud() {
    const run = this.run!;
    const level = this.game!.level;
    const titles: Record<Mode, string> = {
      adventure: `${level.id}  ${level.name}`, heroic: `Hrdina ${level.id}`, iron: `Železná želva ${level.id}`,
      challenge: `Výzva ${level.id}`, rush: level.name, endless: 'Nekonečný proud',
    };
    const lives = run.mode === 'challenge' || run.mode === 'endless' || level.boss || this.save.settings.calm ? null : run.lives;
    return { title: titles[run.mode], lives, baseScore: run.score };
  }

  private drawMenuBackdrop(t: number): void {
    this.backdrop ??= makeBackground({ ...LEVELS[0], id: 'menu', paths: [], shooter: { type: 'fixed', at: [[640, 360]] } }, []);
    const g = this.g;
    g.drawImage(this.backdrop, 0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const x = ((i * 36 + t * 30) % 1440) - 80;
      const y = 660 + Math.sin(x / 90) * 24;
      drawBall(g, x, y, Math.floor(i / 3) % 6, x, 0, t);
    }
    drawTurtle(g, 170, 420, Math.sin(t * 0.7) * 0.6 - 1.2, 1, 3, t, 0, false);
    drawTurtle(g, 1110, 420, -Math.PI / 2 - 0.5 + Math.sin(t * 0.6) * 0.4, 0, 2, t + 2, 0, false);
  }

  // ---------- průběh hry ----------

  private show(...content: (Node | string | false | null)[]): void {
    this.ui.replaceChildren(el('div', { className: 'screen' }, el('div', { className: 'panel' }, ...content)));
    this.cv.classList.remove('playing');
  }

  private hide(): void {
    this.ui.replaceChildren();
    this.cv.classList.add('playing');
  }

  private levelFor(run: Run): LevelDef {
    if (run.mode === 'iron') return IRON[run.level];
    if (run.mode === 'endless') return { ...LEVELS[run.level], stones: 0.015 };
    return LEVELS[run.level];
  }

  private begin(run: Run): void {
    this.run = run;
    const level = this.levelFor(run);
    const calm = this.save.settings.calm;
    const opts: Options = { seed: (Math.random() * 1e9) | 0, speedMul: calm ? 0.65 : 1 };
    if (run.mode === 'heroic') {
      opts.speedMul! *= 1.3;
      opts.extraColors = 1;
    }
    if (run.mode === 'challenge') opts.timeLimit = 180;
    if (run.mode === 'endless') opts.endless = true;
    this.game = new Game(level, opts);
    this.renderer = new Renderer(this.g, this.game);
    this.ended = false;
    this.acc = 0;
    this.paused = true;
    setMusic(level.zone);
    // přehrání staršího levelu nesmí přepsat rozehrané „Pokračovat“
    if (run.mode === 'adventure' && run.level >= (this.save.run?.level ?? 0)) {
      this.save.run = { level: run.level, lives: run.lives, score: run.score };
      store(this.save);
    }
    const hint = level.boss
      ? 'Poraz strážce: střílej po něm mezerami a dělej komba. Fialové koule sestřel.'
      : level.shooter.type === 'dual'
        ? 'Klikni na druhý oltář a želva přeskočí.'
        : level.shooter.type === 'slideX' || level.shooter.type === 'slideY'
          ? 'Želva se posouvá za myší a střílí na stranu, kde je kurzor.'
          : run.mode === 'challenge'
            ? `Máš tři minuty. Mety na hvězdy: ${goals(level).map(fmt).join(' / ')}`
            : 'Levé tlačítko střílí, pravé prohodí perlu.';
    this.show(
      el('h2', {}, level.boss ? level.boss.name : level.name),
      el('p', {}, ZONES[level.zone].name),
      el('p', {}, hint),
      !level.boss && (run.mode === 'adventure' || run.mode === 'heroic') && el('p', {}, `Bonus za rychlost do ${clock(level.aceTime)}`),
      el('div', { className: 'row' }, button('Hrát', () => this.resume(), 'primary')),
    );
  }

  pause(): void {
    if (!this.game || this.paused || this.ended) return;
    this.paused = true;
    this.show(
      el('h2', {}, 'Pauza'),
      el('div', { className: 'menu' },
        button('Pokračovat', () => this.resume(), 'primary'),
        button('Začít level znovu', () => this.begin(this.run!)),
        button('Celá obrazovka', () => this.fullscreen()),
        button('Nastavení', () => this.settings(() => { this.paused = false; this.pause(); })),
        button('Do nabídky', () => this.menu()),
      ),
    );
  }

  private resume(): void {
    unlockAudio();
    this.paused = false;
    this.hide();
  }

  private fullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  }

  private finish(): void {
    const game = this.game!;
    const run = this.run!;
    const calm = this.save.settings.calm;
    const before = run.score;

    if (run.mode === 'endless') {
      this.record('endless', game.score, game.time);
      return this.summary('Proud tě přemohl', [`Body: ${fmt(game.score)}`, `Čas: ${clock(game.time)}`], 'Hrát znovu', () => this.begin({ ...run }));
    }
    if (run.mode === 'challenge') {
      if (game.state === 'won') this.record(`C${game.level.id}`, game.score, game.time);
      const best = this.save.best[`C${game.level.id}`]?.score ?? 0;
      return this.summary(game.state === 'won' ? 'Čas vypršel' : 'Propast byla rychlejší', [`Body: ${fmt(game.score)}  ${stars(game.level, game.score)}`, `Rekord: ${fmt(best)}`, `Mety: ${goals(game.level).map(fmt).join(' / ')}`], 'Hrát znovu', () => this.begin({ ...run }));
    }

    if (game.state === 'lost') {
      if (game.level.boss || calm) {
        return this.summary('Ještě jednou!', ['Žádný život nepřicházíš.'], 'Zkusit znovu', () => this.begin({ ...run }));
      }
      const lives = run.lives - 1;
      if (lives > 0) {
        return this.summary('Řetěz spadl do propasti', [`Zbývají životy: ${lives}`], 'Zkusit znovu', () => this.begin({ ...run, lives }));
      }
      if (run.mode === 'iron') {
        this.record('iron', run.score + game.score, run.level);
        return this.summary('Konec zkoušky', [`Zdolaných levelů: ${run.level}`, `Body: ${fmt(run.score + game.score)}`], 'Od začátku', () => this.begin({ mode: 'iron', level: 0, lives: 1, score: 0 }));
      }
      // záchytný bod: 1. nebo 6. level oblasti
      const inZone = run.level % PER_ZONE;
      const back = run.level - inZone + (inZone >= 5 ? 5 : 0);
      const restart: Run = { mode: run.mode, level: back, lives: 3, score: 0 };
      this.save.run = run.mode === 'adventure' ? { level: back, lives: 3, score: 0 } : this.save.run;
      store(this.save);
      return this.summary('Došly životy', [`Pokračuješ od levelu ${LEVELS[back].id}.`], 'Pokračovat', () => this.begin(restart));
    }

    const bonus = game.timeBonus();
    run.score += game.score + bonus;
    const extra = Math.floor(run.score / CFG.extraLifeEvery) - Math.floor(before / CFG.extraLifeEvery);
    if (run.mode !== 'iron') run.lives += extra;
    const lines = [`Body za level: ${fmt(game.score)}`, `Čas: ${clock(game.time)}`];
    if (bonus) lines.push(`Bonus za rychlost: +${fmt(bonus)}`);
    if (extra && run.mode !== 'iron') lines.push('Získáváš život navíc!');
    this.record(run.mode === 'heroic' ? `H${game.level.id}` : game.level.id, game.score + bonus, game.time);

    const last = run.mode === 'iron' ? IRON.length - 1 : LEVELS.length - 1;
    let next: number | null = run.level < last ? run.level + 1 : null;
    if (run.mode === 'rush') next = BOSS_INDEXES.find((i) => i > run.level) ?? null;
    if (run.mode === 'adventure') {
      this.save.unlocked = Math.max(this.save.unlocked, Math.min(run.level + 1, last));
      if (next === null) this.save.finished = true;
      this.save.run = next === null ? null : { level: next, lives: run.lives, score: run.score };
      store(this.save);
    }
    run.time = (run.time ?? 0) + game.time;
    if (run.mode === 'rush' && next === null) {
      return this.summary('Všichni strážci poraženi!', [`Celkový čas: ${clock(run.time)}`, `Body: ${fmt(run.score)}`], 'Do nabídky', () => this.menu());
    }
    if (next === null) {
      run.score += run.lives * 50000;
      return this.summary('Poklad chrámu je tvůj!', [...lines, `Celkem: ${fmt(run.score)}`], 'Do nabídky', () => this.menu());
    }
    this.summary(game.level.boss ? 'Strážce poražen!' : 'Level hotový!', lines, 'Další level', () => this.begin({ ...run, level: next }));
  }

  private record(id: string, score: number, time: number): void {
    const old = this.save.best[id];
    if (!old || score > old.score) this.save.best[id] = { score, time };
    store(this.save);
  }

  private summary(title: string, lines: string[], action: string, go: () => void): void {
    this.show(
      el('h2', {}, title),
      ...lines.map((l) => el('p', {}, l)),
      el('div', { className: 'row' }, button(action, go, 'primary'), button('Do nabídky', () => this.menu())),
    );
  }

  // ---------- nabídky ----------

  menu(): void {
    this.game = null;
    this.renderer = null;
    this.run = null;
    this.paused = false;
    setMusic(0);
    const s = this.save;
    const cont = s.run;
    this.show(
      el('h1', {}, 'Zlatá želva'),
      el('p', {}, 'Chrám perel'),
      el('div', { className: 'menu' },
        cont ? button(`Pokračovat (level ${LEVELS[cont.level].id})`, () => this.begin({ mode: 'adventure', ...cont }), 'primary') : null,
        button(cont ? 'Mapa levelů' : 'Dobrodružství', () => (cont || s.unlocked ? this.map('adventure') : this.begin({ mode: 'adventure', level: 0, lives: 3, score: 0 })), cont ? '' : 'primary'),
        button('Další režimy', () => this.modes()),
        button('Jak se hraje', () => this.help()),
        button('Nastavení', () => this.settings(() => this.menu())),
      ),
    );
  }

  private modes(): void {
    const u = this.save.unlocked;
    const item = (label: string, note: string, open: boolean, lock: string, go: () => void) =>
      el('div', {}, button(label, go, '', !open), el('p', {}, open ? note : `🔒 ${lock}`));
    this.show(
      el('h2', {}, 'Další režimy'),
      item('Výzvy', 'Tři minuty na co nejvíc bodů.', u >= 1, 'Dohraj první level.', () => this.map('challenge')),
      item('Nekonečný proud', 'Perly nikdy nedojdou.', u >= 3, 'Dohraj tři levely.', () => this.begin({ mode: 'endless', level: 8, lives: 1, score: 0 })),
      item('Souboj strážců', 'Všichni bossové po sobě.', u >= PER_ZONE, 'Poraz prvního strážce.', () => this.begin({ mode: 'rush', level: BOSS_INDEXES[0], lives: 3, score: 0 })),
      item('Železná želva', 'Deset těžkých levelů, jediný život.', u >= PER_ZONE * 2, 'Dohraj dvě oblasti.', () => this.begin({ mode: 'iron', level: 0, lives: 1, score: 0 })),
      item('Hrdinský režim', 'Rychlejší a barevnější dobrodružství.', this.save.finished, 'Dohraj dobrodružství.', () => this.map('heroic')),
      el('div', { className: 'row' }, button('Zpět', () => this.menu())),
    );
  }

  private map(mode: 'adventure' | 'challenge' | 'heroic'): void {
    const u = this.save.unlocked;
    const zones = ZONES.map((z, zi) => {
      const levels = Array.from({ length: PER_ZONE }, (_, i) => {
        const index = zi * PER_ZONE + i;
        const level = LEVELS[index];
        if (mode === 'challenge' && level.boss) return null;
        const open = mode === 'heroic' || index <= u;
        const key = mode === 'challenge' ? `C${level.id}` : mode === 'heroic' ? `H${level.id}` : level.id;
        const best = this.save.best[key];
        const mark = mode === 'challenge' && best ? stars(level, best.score) : '';
        const b = button(level.boss ? '☠' : String(i + 1) + (mark ? ` ${mark}` : ''), () => this.begin({ mode, level: index, lives: 3, score: 0 }), best ? 'small done' : 'small', !open);
        b.title = `${level.name}${best ? ` – rekord ${fmt(best.score)}` : ''}`;
        return b;
      });
      return el('div', { className: 'zone' }, el('h3', {}, `${zi + 1}. ${z.name}`), el('div', { className: 'levels' }, ...levels));
    });
    this.show(el('h2', {}, mode === 'challenge' ? 'Výzvy' : mode === 'heroic' ? 'Hrdinský režim' : 'Mapa'), ...zones, el('div', { className: 'row' }, button('Zpět', () => this.menu())));
  }

  private help(): void {
    this.show(
      el('h2', {}, 'Jak se hraje'),
      el('p', {}, 'Miř myší, levým tlačítkem vystřel. Pravé tlačítko nebo mezerník prohodí perly.'),
      el('p', {}, 'Tři a víc stejných perel zmizí. Řetěz nesmí dojet do propasti.'),
      el('p', {}, 'Naplň ukazatel Poklad, pak vyčisti dráhu.'),
      el('p', {}, 'Střela skrz mezeru, komba a série dávají body navíc. Sbírej květy.'),
      el('p', {}, 'Perly se znakem mají zvláštní sílu: zmiz je v trojici.'),
      el('p', {}, 'Nabitou krunýřovou vlnu spustíš klávesou Q. Pauza je Esc.'),
      el('div', { className: 'row' }, button('Zpět', () => this.menu(), 'primary')),
    );
  }

  private settings(back: () => void): void {
    const s = this.save.settings;
    const slider = (label: string, key: 'music' | 'sound') =>
      el('label', {}, label, el('input', {
        type: 'range', min: '0', max: '1', step: '0.05', value: String(s[key]),
        oninput: (e: Event) => {
          s[key] = Number((e.target as HTMLInputElement).value);
          setVolumes(s);
          store(this.save);
        },
      }));
    const calm = el('input', {
      type: 'checkbox', checked: s.calm,
      onchange: (e: Event) => {
        s.calm = (e.target as HTMLInputElement).checked;
        store(this.save);
      },
    });
    const code = el('textarea', { placeholder: 'Sem vlož záložní kód' }) as HTMLTextAreaElement;
    this.show(
      el('h2', {}, 'Nastavení'),
      slider('Hudba', 'music'),
      slider('Zvuky', 'sound'),
      el('label', {}, 'Klidný režim (pomalejší, bez ztráty životů)', calm),
      el('p', {}, 'Klidný režim se projeví od dalšího spuštění levelu.'),
      el('div', { className: 'row' }, button('Celá obrazovka', () => this.fullscreen(), 'small')),
      code,
      el('div', { className: 'row' },
        button('Zálohovat postup', () => { code.value = exportCode(this.save); code.select(); }, 'small'),
        button('Obnovit ze zálohy', () => {
          const restored = importCode(code.value);
          if (!restored) {
            code.value = '';
            code.placeholder = 'Tenhle kód neplatí.';
            return;
          }
          this.save = restored;
          store(restored);
          setVolumes(restored.settings);
          this.menu();
        }, 'small'),
        button('Smazat postup', () => {
          const wipe = button('Opravdu smazat vše?', () => {
            this.save = fresh();
            store(this.save);
            this.menu();
          }, 'small');
          code.replaceWith(wipe);
        }, 'small'),
      ),
      el('div', { className: 'row' }, button('Zpět', back, 'primary')),
    );
  }
}
