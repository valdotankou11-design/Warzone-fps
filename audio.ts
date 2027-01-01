import { weapons } from './config';
// AudioManager : musique, ambiances et bruitages entièrement synthétisés (aucun fichier, aucune licence tierce).
// Bus : général > musique / ambiance / armes / effets ; la voix passe par la synthèse vocale de l'appareil.
import { settings } from './settings';

export type Music = 'menu' | 'intro' | 'briefing' | 'explore' | 'stealth' | 'discovery' | 'combat' | 'tension' | 'victory' | 'defeat' | 'none';
export type Ambience = 'menu' | 'base' | 'desert' | 'industry' | 'forest' | 'indoor' | 'none';
export type Surface = 'concrete' | 'sand' | 'grass' | 'wood' | 'metal' | 'snow';
export type Sfx = 'click' | 'buy' | 'equip' | 'deny' | 'objective' | 'level' | 'door' | 'key' | 'granted' | 'paper' | 'pickup' | 'terminal' | 'radio';

// tempo, accords (notes MIDI de la basse + intervalles) et instruments de chaque ambiance musicale
type Theme = { bpm: number; chords: [number, number[]][]; pad: number; bass?: string; drum?: string; snare?: string; motif?: (number | null)[]; once?: boolean };
const min = [0, 7, 12, 15], maj = [0, 7, 12, 16], sus = [0, 7, 12, 14];
export const THEMES: Record<Exclude<Music, 'none'>, Theme> = {
  menu: { bpm: 72, chords: [[38, min], [34, maj], [41, maj], [36, sus]], pad: .5, bass: 'x.......x.......', drum: 'x.......x...x...', motif: [62, null, null, 65, null, null, 64, null, 62, null, null, null, 57, null, null, null] },
  intro: { bpm: 80, chords: [[38, min], [38, min], [34, maj], [36, sus]], pad: .55, bass: 'x...x...x...x...', drum: 'x.......x.....x.', motif: [50, null, null, null, 57, null, null, null, 53, null, null, null, 55, null, null, null] },
  briefing: { bpm: 66, chords: [[38, min], [36, sus]], pad: .4, bass: 'x...............', motif: [null, null, 69, null, null, null, null, null, null, null, 65, null, null, null, null, null] },
  explore: { bpm: 70, chords: [[38, sus], [41, maj], [34, maj], [36, sus]], pad: .3, motif: [null, null, null, null, 62, null, null, null, null, null, null, null, 57, null, null, null] },
  stealth: { bpm: 92, chords: [[38, min], [39, min]], pad: .22, bass: 'x..x....x..x....', drum: '....x.......x...' },
  discovery: { bpm: 76, chords: [[41, maj], [43, sus], [45, min], [43, sus]], pad: .5, motif: [65, null, 69, null, 72, null, null, null, 74, null, 72, null, 69, null, null, null] },
  combat: { bpm: 132, chords: [[38, min], [38, min], [34, maj], [36, maj]], pad: .28, bass: 'x.xx.xx.x.xx.xx.', drum: 'x...x.x.x...x.x.', snare: '....x.......x...' },
  tension: { bpm: 104, chords: [[38, min], [39, min]], pad: .35, bass: 'x.x.x.x.x.x.x.x.', drum: 'x..x....x..x....', motif: [74, null, null, null, 75, null, null, null, 74, null, null, null, 73, null, null, null] },
  victory: { bpm: 90, chords: [[38, maj], [43, maj], [45, maj], [38, maj]], pad: .55, bass: 'x...x...x...x...', drum: 'x.......x...x.x.', motif: [62, null, 66, null, 69, null, 74, null, null, null, 73, null, 74, null, null, null], once: true },
  defeat: { bpm: 60, chords: [[38, min], [34, maj], [33, min], [38, min]], pad: .45, motif: [62, null, null, null, 60, null, null, null, 58, null, null, null, 57, null, null, null], once: true },
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

// Une signature par arme, dans l'ordre de weapons (config.ts).
// crack [Hz, niveau, durée, Q] · blast [Hz, niveau, durée] · thump [Hz départ, Hz fin, niveau, durée] · mech [instant, Hz, niveau, durée, Q] · echo [Hz, niveau, durée]
type GunSound = { gain: number; crack: [number, number, number, number]; blast: [number, number, number]; thump: [number, number, number, number]; mech: [number, number, number, number, number][]; echo: [number, number, number]; ring?: number };
export const GUN_SOUNDS: GunSound[] = [
  // AK-47 : grave et rauque, lourde culasse qui claque
  { gain: .8, crack: [1700, .7, .07, .8], blast: [2100, .75, .13], thump: [150, 48, .8, .13], mech: [[.045, 900, .2, .03, 4], [.075, 1500, .16, .025, 5]], echo: [620, .1, .42] },
  // Pistolet 9 mm : sec, bref, culasse légère
  { gain: .65, crack: [3000, .7, .045, 1], blast: [3400, .5, .07], thump: [230, 80, .5, .07], mech: [[.04, 2800, .18, .018, 6], [.066, 3600, .12, .015, 7]], echo: [1300, .05, .2] },
  // Précision (.308 à verrou) : claquement énorme, longue réverbération, puis manœuvre du verrou
  { gain: .95, crack: [2300, 1, .09, .6], blast: [1500, .95, .3], thump: [120, 32, 1, .34], mech: [[.42, 1900, .3, .045, 6], [.56, 1100, .34, .06, 4], [.74, 1400, .3, .05, 5], [.86, 2600, .26, .03, 7]], echo: [430, .2, 1.1] },
  // Pompe : « boum » large et mat, puis les deux temps de la pompe
  { gain: .95, crack: [1100, .65, .1, .5], blast: [950, 1.1, .28], thump: [95, 34, 1, .28], mech: [[.36, 700, .42, .07, 2.5], [.52, 1150, .48, .06, 3]], echo: [380, .15, .7] },
  // M4A1 : claquant et aigu, ressort de crosse qui résonne
  { gain: .72, crack: [3600, .85, .045, .9], blast: [3000, .55, .09], thump: [190, 70, .55, .08], mech: [[.035, 2200, .15, .02, 6]], echo: [950, .08, .34], ring: 1180 },
  // MP5 : « tchac » compact et feutré, culasse à galets très présente
  { gain: .55, crack: [2100, .45, .035, 1.6], blast: [1800, .6, .065], thump: [170, 75, .55, .065], mech: [[.028, 1700, .3, .022, 5], [.055, 2500, .2, .018, 6]], echo: [900, .035, .16] },
  // SVD : plus sec que le fusil à verrou, écho métallique, pas de manœuvre
  { gain: .85, crack: [2800, .95, .065, .7], blast: [1900, .8, .2], thump: [135, 42, .85, .2], mech: [[.07, 1300, .24, .035, 5], [.11, 2000, .2, .03, 6]], echo: [700, .16, .8], ring: 760 },
  // SPAS-12 semi-auto : coup de canon métallique, culasse qui cycle vite
  { gain: .9, crack: [1500, .75, .08, .6], blast: [1300, 1, .2], thump: [110, 40, .95, .2], mech: [[.08, 850, .36, .045, 3], [.15, 1600, .32, .035, 4]], echo: [460, .12, .5], ring: 430 },
  // M249 : martèlement sourd, cliquetis des maillons
  { gain: .75, crack: [2000, .65, .05, .7], blast: [1500, .85, .12], thump: [125, 45, .85, .11], mech: [[.03, 3900, .13, .012, 9], [.048, 3100, .11, .012, 9], [.062, 1000, .2, .025, 4]], echo: [520, .08, .36] },
  // Desert Eagle .50 : détonation très grave et puissante, culasse massive
  { gain: 1, crack: [1900, .95, .075, .6], blast: [1700, 1, .2], thump: [135, 30, 1.1, .26], mech: [[.085, 1250, .34, .035, 5], [.13, 2100, .28, .03, 6]], echo: [500, .15, .65], ring: 290 },
];
export class AudioManager {
  private ctx: AudioContext | null = null; private bus!: Record<'master' | 'music' | 'amb' | 'gun' | 'fx', GainNode>;
  private sky: { key: string; bed: GainNode | null; stop: (() => void)[] } = { key: 'none', bed: null, stop: [] };
  private chop: { pan: PannerNode; stop: () => void } | null = null;
  private noise!: AudioBuffer; private theme: Music = 'none'; private layer: GainNode | null = null; private step = 0; private next = 0;
  private place: Ambience = 'none'; private bed: GainNode | null = null; private bedStop: (() => void)[] = []; private event = 0; private spots: { gain: GainNode; pan: PannerNode }[] = [];
  private wantTheme: Music = 'menu'; private wantPlace: Ambience = 'menu';

  constructor() {
    if (typeof window === 'undefined') return;
    // les navigateurs mobiles n'autorisent le son qu'après un geste
    const wake = () => this.unlock();
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) { this.ctx.suspend(); this.hush(); } else this.ctx.resume(); });
    setInterval(() => this.tick(), 60);
  }
  unlock() {
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; }
      const c = this.ctx, comp = c.createDynamicsCompressor(), gain = () => c.createGain();
      this.bus = { master: gain(), music: gain(), amb: gain(), gun: gain(), fx: gain() };
      this.bus.master.connect(comp).connect(c.destination);
      for (const k of ['music', 'amb', 'gun', 'fx'] as const) this.bus[k].connect(this.bus.master);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.volumes();
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
  }
  get ready() { return this.ctx?.state === 'running'; }
  get state() { return { music: this.theme, ambience: this.place }; }
  private volumes() {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (g: GainNode, v: number) => g.gain.setTargetAtTime(v, t, .05);
    set(this.bus.master, settings.vol); set(this.bus.music, settings.volmusic * .6); set(this.bus.amb, settings.volamb * .8); set(this.bus.gun, settings.volgun); set(this.bus.fx, settings.volfx);
  }
  // ───── briques sonores ─────
  private env(to: AudioNode, t: number, peak: number, attack: number, decay: number) {
    const g = this.ctx!.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay); g.connect(to); return g;
  }
  private tone(to: AudioNode, f: number, t: number, peak: number, decay: number, type: OscillatorType = 'sine', end = f, attack = .005) {
    const o = this.ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (end !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + attack + decay);
    o.connect(this.env(to, t, peak, attack, decay)); o.start(t); o.stop(t + attack + decay + .05);
  }
  private burst(to: AudioNode, t: number, peak: number, decay: number, f: number, type: BiquadFilterType = 'lowpass', q = .7, attack = .002) {
    const c = this.ctx!, s = c.createBufferSource(), flt = c.createBiquadFilter(); s.buffer = this.noise; flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    s.connect(flt).connect(this.env(to, t, peak, attack, decay)); s.start(t, Math.random() * 1.2); s.stop(t + attack + decay + .05);
  }
  // ───── musique ─────
  music(m: Music) { this.wantTheme = m; }
  private switchTheme() {
    const c = this.ctx!, t = c.currentTime, old = this.layer;
    if (old) { old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 1.6); setTimeout(() => old.disconnect(), 4500); }
    this.theme = this.wantTheme; this.layer = null; if (this.theme === 'none') return;
    this.layer = c.createGain(); this.layer.gain.setValueAtTime(0, t); this.layer.gain.linearRampToValueAtTime(1, t + 1.6); this.layer.connect(this.bus.music);
    this.step = 0; this.next = t + .05;
  }
  private score() {
    const c = this.ctx!, th = THEMES[this.theme as Exclude<Music, 'none'>], out = this.layer!, dur = 60 / th.bpm / 4;
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .25) {
      const t = this.next, i = this.step % 16, bar = Math.floor(this.step / 16), [root, iv] = th.chords[bar % th.chords.length];
      if (th.once && bar >= th.chords.length) return;
      if (i === 0) for (const n of iv) for (const d of [-.08, .08]) { // nappe : deux dents de scie adoucies
        const o = c.createOscillator(), f = c.createBiquadFilter(), len = dur * 16; o.type = 'sawtooth'; o.frequency.value = hz(root + 12 + n + d); f.type = 'lowpass'; f.frequency.value = this.theme === 'combat' ? 1100 : 650;
        o.connect(f).connect(this.env(out, t, th.pad * .045, len * .35, len * .75)); o.start(t); o.stop(t + len * 1.15);
      }
      if (th.bass?.[i] === 'x') this.tone(out, hz(root), t, .28, dur * 2.2, 'triangle');
      if (th.drum?.[i] === 'x') { this.tone(out, 110, t, .5, .22, 'sine', 42); this.burst(out, t, .12, .12, 220); }
      if (th.snare?.[i] === 'x') this.burst(out, t, .22, .13, 1800, 'bandpass');
      if (this.theme === 'combat' && i % 2) this.burst(out, t, .05, .03, 6000, 'highpass');
      const m = th.motif?.[i];
      if (m && (th.once || bar % 4 > 1 || this.theme === 'discovery' || this.theme === 'tension')) { this.tone(out, hz(m), t, .1, dur * 6, 'triangle', hz(m), .04); this.tone(out, hz(m - 12), t, .05, dur * 6, 'sine', hz(m - 12), .04); }
      this.next += dur; this.step++;
    }
  }
  // ───── ambiances ─────
  ambience(a: Ambience) { this.wantPlace = a; }
  // bruit continu de la météo (pluie, vent de poussière), indépendant de l'ambiance du lieu
  weather(kind: 'none' | 'rain' | 'wind', muffled = false) {
    const key = kind + (muffled ? '-in' : '');
    if (!this.ready || key === this.sky.key) return;
    const c = this.ctx!, t = c.currentTime, old = this.sky.bed, stop = this.sky.stop;
    if (old) { old.gain.setTargetAtTime(0, t, .5); setTimeout(() => { stop.forEach(f => f()); old.disconnect(); }, 2500); }
    this.sky = { key, bed: null, stop: [] };
    if (kind === 'none') return;
    const bed = this.sky.bed = c.createGain(); bed.gain.setValueAtTime(0, t); bed.gain.setTargetAtTime(muffled ? .35 : 1, t, .8); bed.connect(this.bus.amb);
    for (const [type, f, level] of (kind === 'rain' ? [['highpass', 1800, .09], ['lowpass', 420, .14]] : [['bandpass', 480, .2], ['lowpass', 180, .18]]) as [BiquadFilterType, number, number][]) {
      const s = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; s.loop = true; flt.type = type; flt.frequency.value = muffled ? Math.min(f, 700) : f; g.gain.value = level; s.connect(flt).connect(g).connect(bed); s.start(); this.sky.stop.push(() => s.stop());
    }
  }
  private switchPlace() {
    const c = this.ctx!, t = c.currentTime, old = this.bed, stop = this.bedStop;
    if (old) { old.gain.setTargetAtTime(0, t, .4); setTimeout(() => { stop.forEach(f => f()); old.disconnect(); }, 2200); }
    this.place = this.wantPlace; this.bed = null; this.bedStop = []; if (this.place === 'none') return;
    const bed = this.bed = c.createGain(); bed.gain.setValueAtTime(0, t); bed.gain.setTargetAtTime(1, t, .6); bed.connect(this.bus.amb);
    // souffle continu (vent ou ventilation), dont le volume respire lentement
    const wind = (type: BiquadFilterType, f: number, level: number, rate: number) => {
      const s = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
      s.buffer = this.noise; s.loop = true; flt.type = type; flt.frequency.value = f; g.gain.value = level; lfo.frequency.value = rate; depth.gain.value = level * .6;
      lfo.connect(depth).connect(g.gain); s.connect(flt).connect(g).connect(bed); s.start(); lfo.start(); this.bedStop.push(() => { s.stop(); lfo.stop(); });
    };
    const hum = (f: number, level: number) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = level; o.connect(g).connect(bed); o.start(); this.bedStop.push(() => o.stop()); };
    if (this.place === 'indoor') { wind('lowpass', 260, .09, .11); hum(100, .012); hum(50, .03); }
    else { wind('lowpass', this.place === 'forest' ? 520 : 380, this.place === 'desert' ? .2 : .11, .13); if (this.place === 'desert') wind('bandpass', 900, .03, .07); if (this.place === 'industry') { hum(55, .04); wind('bandpass', 180, .08, .31); } }
    this.event = t + 3;
  }
  // bruits lointains aléatoires : guerre, véhicules, oiseaux, métal
  private life() {
    const c = this.ctx!, t = c.currentTime; if (!this.bed || t < this.event) return;
    this.event = t + 3 + Math.random() * 6; const out = this.bed, p = this.place, r = Math.random();
    if (p === 'indoor') return this.burst(out, t, .05, .5, 140);
    if (p === 'forest' && r < .55) { const f = 1800 + Math.random() * 1400; for (let i = 0; i < 3; i++) this.tone(out, f, t + i * .16, .035, .09, 'sine', f * 1.35); return; }
    if (r < .3) { this.burst(out, t, .3, 1.6, 120, 'lowpass', .7, .05); this.tone(out, 55, t, .16, 1.2, 'sine', 28); } // explosion lointaine
    else if (r < .5) for (let i = 0, n = 3 + Math.floor(Math.random() * 6); i < n; i++) this.burst(out, t + i * .09, .09, .09, 700); // rafale lointaine
    else if (r < .65) { this.tone(out, 48, t, .11, 3.5, 'sawtooth', 62, 1.5); this.burst(out, t, .07, 4, 160, 'lowpass', .7, 1.5); } // véhicule
    else if (p === 'industry' || p === 'base') this.tone(out, 420 + Math.random() * 300, t, .03, .5, 'triangle');
  }
  // source fixe dans le décor (groupe électrogène, ventilation) : plus forte et orientée quand on s'approche
  emitter(x: number, y: number, z: number, f = 62) {
    if (!this.ctx) return () => {};
    const c = this.ctx, pan = c.createPanner(), gain = c.createGain(), o = c.createOscillator(), flt = c.createBiquadFilter(), lfo = c.createOscillator(), depth = c.createGain();
    pan.panningModel = 'equalpower'; pan.distanceModel = 'linear'; pan.refDistance = 2; pan.maxDistance = 24; pan.positionX.value = x; pan.positionY.value = y; pan.positionZ.value = z;
    o.type = 'sawtooth'; o.frequency.value = f; flt.type = 'lowpass'; flt.frequency.value = 340; gain.gain.value = .16; lfo.frequency.value = 11; depth.gain.value = .05;
    lfo.connect(depth).connect(gain.gain); o.connect(flt).connect(gain).connect(pan).connect(this.bus.amb); o.start(); lfo.start();
    const spot = { gain, pan }; this.spots.push(spot);
    return () => { if (!this.spots.includes(spot)) return; this.spots.splice(this.spots.indexOf(spot), 1); o.stop(); lfo.stop(); pan.disconnect(); };
  }
  // rotor d'hélicoptère : battement grave, orienté, qui suit l'appareil ; null = silence
  rotor(at: { x: number; y: number; z: number } | null) {
    if (!at) { this.chop?.stop(); this.chop = null; return; }
    if (!this.ready) return;
    const c = this.ctx!;
    if (!this.chop) {
      const s = c.createBufferSource(), flt = c.createBiquadFilter(), beat = c.createGain(), lfo = c.createOscillator(), depth = c.createGain(), pan = c.createPanner();
      s.buffer = this.noise; s.loop = true; flt.type = 'lowpass'; flt.frequency.value = 230; beat.gain.value = .55; lfo.type = 'square'; lfo.frequency.value = 13; depth.gain.value = .5;
      pan.panningModel = 'equalpower'; pan.distanceModel = 'linear'; pan.refDistance = 8; pan.maxDistance = 75;
      lfo.connect(depth).connect(beat.gain); s.connect(flt).connect(beat).connect(pan).connect(this.bus.amb); s.start(); lfo.start();
      this.chop = { pan, stop: () => { s.stop(); lfo.stop(); pan.disconnect(); } };
    }
    const p = this.chop.pan;
    if (p.positionX) { p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z; } else p.setPosition(at.x, at.y, at.z);
  }
  listener(x: number, y: number, z: number, yaw: number) {
    const l = this.ctx?.listener; if (!l) return; const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); } // Firefox
  }
  // ───── bruitages ─────
  beep(f: number, d: number, bus: 'volgun' | 'volfx') {
    if (!this.ready) return; const t = this.ctx!.currentTime; this.tone(this.bus[bus === 'volgun' ? 'gun' : 'fx'], f, t, .4, d, 'sawtooth', 30);
  }
  // détonation propre à chaque arme (GUN_SOUNDS) : claquement, souffle, coup grave, culasse, écho.
  // far : distance en mètres — le tir lointain perd ses aigus et sa mécanique, l'écho domine.
  shot(weapon: number, far = 0) {
    if (!this.ready) return; const c = this.ctx!, t = c.currentTime, p = GUN_SOUNDS[weapon] ?? GUN_SOUNDS[0];
    const out = c.createGain(), k = p.gain * 2 / (1 + far * .06), air = c.createBiquadFilter(), v = 1 + (Math.random() - .5) * .06;
    out.gain.value = k; air.type = 'lowpass'; air.frequency.value = far > 3 ? Math.max(700, 14000 / (1 + far * .25)) : 18000; out.connect(air).connect(this.bus.gun);
    const L = 1.45; /* les exponentielles deviennent inaudibles avant leur fin */ const [cf, cp, cd0, cq] = p.crack, cd = cd0 * L; this.burst(out, t, cp, cd, cf * v, 'bandpass', cq, .001); this.burst(out, t, cp * .5, cd * .35, cf * 2.1 * v, 'highpass', .7, .001);
    const [bf, bp, bd] = p.blast; this.burst(out, t, bp, bd * L, bf * v, 'lowpass', .8);
    const [f0, f1, tp, td] = p.thump; this.tone(out, f0 * v, t, tp, td * L, 'sine', f1, .002); this.tone(out, f0 * 2.4 * v, t, tp * .35, td * .4, 'triangle', f1 * 2, .001);
    if (far < 8) for (const [at, f, peak, d, q] of p.mech) this.burst(out, t + at, peak, d, f, 'bandpass', q, .001);
    const [ef, ep, ed] = p.echo, wet = 1 + Math.min(far, 40) * .03; this.burst(out, t + .06, ep * wet, ed, ef, 'bandpass', .6, .03); this.burst(out, t + .19, ep * wet * .5, ed * .8, ef * .7, 'lowpass', .7, .04);
    if (p.ring) this.tone(out, p.ring, t + .004, .05, .22, 'sine', p.ring * .985);
  }
  footstep(surface: Surface, loud: number) {
    if (!this.ready) return; const t = this.ctx!.currentTime, out = this.bus.fx, v = loud * (.9 + Math.random() * .2);
    const [f, type, d] = ({ concrete: [900, 'bandpass', .06], sand: [2400, 'highpass', .09], grass: [3800, 'highpass', .07], wood: [420, 'lowpass', .08], metal: [1500, 'bandpass', .07], snow: [1300, 'bandpass', .12] } as const)[surface];
    this.burst(out, t, (surface === 'sand' || surface === 'grass' ? .07 : .2) * v, d, f, type, 1.2); this.tone(out, surface === 'wood' ? 150 : 85, t, .14 * v, .06, 'sine', 50);
    if (surface === 'snow') for (let i = 1; i < 4; i++) this.burst(out, t + i * .022, .05 * v, .025, 2200 + i * 500, 'bandpass', 3); // crissement
    if (surface === 'metal') this.tone(out, 610, t, .03 * v, .12, 'triangle');
  }
  // impact d'une balle : chaque matière a son bruit
  impact(kind: string, far = 0) {
    if (!this.ready) return; const t = this.ctx!.currentTime + .03, out = this.bus.fx, k = 1 / (1 + far * .09), r = .92 + Math.random() * .16;
    const n = (peak: number, d: number, f: number, type: BiquadFilterType = 'bandpass', q = 1, at = 0) => this.burst(out, t + at, peak * k, d, f * r, type, q, .001);
    const s = (f: number, peak: number, d: number, type: OscillatorType = 'sine', end = f, at = 0) => this.tone(out, f * r, t + at, peak * k, d, type, end * r, .001);
    switch (kind) {
      case 'metal': s(2350, .12, .22, 'triangle', 2200); s(3900, .05, .14); n(.3, .03, 4000, 'highpass'); break;
      case 'wood': n(.5, .06, 900, 'bandpass', 2); s(210, .3, .07, 'triangle', 120); break;
      case 'snow': n(.34, .13, 700, 'lowpass'); n(.1, .07, 2600, 'bandpass', 2, .02); break; // « pouf » étouffé
      case 'sand': n(.34, .12, 1800, 'bandpass', .8); n(.12, .14, 3800, 'highpass', .7, .04); break;
      case 'dirt': case 'grass': n(.45, .09, 420, 'lowpass'); n(.14, .08, 2400, 'bandpass', 1.5, .03); break;
      case 'fabric': n(.36, .07, 600, 'lowpass'); n(.12, .12, 3200, 'highpass', .7, .05); break; // sac percé qui fuit
      case 'glass': for (let i = 0; i < 5; i++) { s(3200 + i * 620, .07, .12, 'triangle', 3000 + i * 600, i * .022); n(.14, .03, 6000, 'highpass', .7, i * .02); } break;
      case 'rock': n(.45, .05, 2600, 'bandpass', 1.5); s(1500, .05, .09, 'sine', 700, .01); break;
      case 'rubber': s(150, .35, .09, 'sine', 70); n(.18, .04, 500, 'lowpass'); break;
      case 'flesh': n(.4, .08, 500, 'lowpass'); s(130, .2, .06, 'sine', 60); break;
      case 'leaf': n(.18, .1, 4500, 'highpass'); break;
      case 'plaster': n(.4, .07, 1400, 'bandpass', .8); break;
      default: n(.45, .06, 2000, 'bandpass', 1.2); n(.14, .12, 900, 'lowpass', .7, .02); // béton, brique
    }
  }
  // bip de mèche : plus aigu et plus fort à mesure que l'explosion approche (k de 0 à 1)
  fuse(k: number) {
    if (!this.ready) return; const t = this.ctx!.currentTime, out = this.bus.fx, f = 1250 + 900 * k;
    this.tone(out, f, t, .1 + .2 * k, .05, 'square', f, .002); this.tone(out, f * 2, t, .03 + .05 * k, .035, 'sine', f * 2, .002);
  }
  // goupille : déclic métallique, anneau qui tinte, cuiller qui se libère
  pin() {
    if (!this.ready) return; const t = this.ctx!.currentTime, out = this.bus.fx;
    this.burst(out, t, .4, .025, 5200, 'bandpass', 4, .001); this.tone(out, 3100, t + .02, .08, .18, 'triangle', 2950); this.burst(out, t + .11, .3, .04, 2200, 'bandpass', 3, .001); this.tone(out, 880, t + .11, .08, .09, 'triangle', 700);
  }
  // poussée des bottes : souffle bref et sourd, plus grave au départ du sol
  thrust(first: boolean) {
    if (!this.ready) return; const t = this.ctx!.currentTime, out = this.bus.fx;
    this.burst(out, t, first ? .5 : .38, first ? .34 : .24, first ? 620 : 980, 'bandpass', .8, .012); this.burst(out, t, .25, .12, 220, 'lowpass', .7, .004); this.tone(out, first ? 120 : 170, t, .18, .2, 'sine', 55);
  }
  // feu d'artifice : détonation lointaine puis crépitement
  firework() {
    if (!this.ready) return; const t = this.ctx!.currentTime + .25, out = this.bus.amb;
    this.tone(out, 85, t, .3, .6, 'sine', 34); this.burst(out, t, .2, .45, 520, 'lowpass', .7, .006);
    for (let i = 0; i < 9; i++) this.burst(out, t + .25 + Math.random() * .7, .06, .02, 3000 + Math.random() * 3500, 'bandpass', 4, .001);
  }
  // courte phrase musicale d'une émote
  jingle(list: number[]) {
    if (!this.ready) return () => {}; const t = this.ctx!.currentTime, out = this.ctx!.createGain(); out.connect(this.bus.fx);
    list.forEach((f, i) => this.tone(out, f, t + i * .14, .14, .22, 'triangle'));
    return () => out.disconnect(); // l'émote interrompue se tait aussitôt
  }
  play(name: Sfx) {
    if (!this.ready) return; const t = this.ctx!.currentTime, o = this.bus.fx;
    const notes = (list: number[], gap: number, type: OscillatorType = 'triangle', peak = .2, d = .18) => list.forEach((m, i) => this.tone(o, hz(m), t + i * gap, peak, d, type));
    if (name === 'click') this.burst(o, t, .12, .025, 2600, 'bandpass');
    else if (name === 'buy') notes([76, 81, 88], .07);
    else if (name === 'equip') { this.burst(o, t, .3, .07, 1200, 'bandpass'); this.burst(o, t + .09, .2, .05, 2400, 'bandpass'); }
    else if (name === 'deny') notes([46, 41], .16, 'square', .14, .14);
    else if (name === 'objective') notes([69, 74, 81], .13, 'triangle', .22, .5);
    else if (name === 'level') notes([62, 69, 74, 78, 81], .1, 'triangle', .2, .45);
    else if (name === 'door') { this.tone(o, 70, t, .25, 1.3, 'sawtooth', 48, .2); this.burst(o, t, .18, 1.3, 420, 'bandpass', 2, .2); this.burst(o, t + 1.45, .5, .2, 240); } // vérin puis butée
    else if (name === 'key') this.tone(o, 1250, t, .14, .06, 'square');
    else if (name === 'granted') notes([79, 86], .12, 'square', .1, .14);
    else if (name === 'paper') for (let i = 0; i < 4; i++) this.burst(o, t + i * .07, .14, .06, 4200 + i * 400, 'highpass');
    else if (name === 'pickup') { this.burst(o, t, .2, .06, 1600, 'bandpass'); notes([72, 79], .08, 'sine', .15, .12); }
    else if (name === 'terminal') notes([84, 91, 88, 96], .06, 'square', .06, .05);
    else this.burst(o, t, .18, .12, 1900, 'bandpass', 3); // radio
  }
  // ───── voix ─────
  say(text: string) {
    const s = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null, level = settings.vol * settings.volvoice;
    if (!s || !level) return; s.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.volume = Math.min(1, level * 1.4); u.rate = 1.02; u.pitch = .9; s.speak(u);
  }
  hush() { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }
  private tick() {
    if (!this.ready) return;
    this.volumes();
    if (this.theme !== this.wantTheme) this.switchTheme();
    if (this.place !== this.wantPlace) this.switchPlace();
    if (this.layer) this.score();
    this.life();
  }
}
export const audio = new AudioManager();
