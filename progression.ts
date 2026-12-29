// Carrière du joueur : expérience, niveau, grade, compteurs et titres. Sans rendu : testable seul.
import { TITLES, tierOf, type Stat } from './titles.ts';

export const MAX_LEVEL = 60;
export const KEY = 'wz-career';
// expérience cumulée demandée pour atteindre le niveau n : chaque palier coûte plus que le précédent
export const xpFor = (n: number) => { let s = 0; for (let k = 0; k < Math.min(n, MAX_LEVEL) - 1; k++) s += 400 + 150 * k + 8 * k * k; return s; };
export const levelOf = (xp: number) => { let n = 1; while (n < MAX_LEVEL && xp >= xpFor(n + 1)) n++; return n; };
export const RANKS: [string, number][] = [['Recrue', 1], ['Soldat', 3], ['Soldat de première classe', 5], ['Caporal', 8], ['Caporal-chef', 11], ['Sergent', 14], ['Sergent-chef', 18], ['Adjudant', 22],
  ['Sous-lieutenant', 26], ['Lieutenant', 30], ['Capitaine', 35], ['Commandant', 40], ['Lieutenant-colonel', 45], ['Colonel', 50], ['Général', 60]];
export const rankIndex = (level: number) => RANKS.reduce((r, [, min], i) => level >= min ? i : r, 0);
// niveau du joueur demandé par les six paliers de la boutique
export const SHOP_GATE = [1, 1, 3, 6, 10, 15, 21, 28];
export const shopTier = (level: number) => SHOP_GATE.reduce((t, min, i) => level >= min ? Math.max(t, i) : t, 1);

export type Played = { seconds: number; kills: number; assists: number; objectives: number; won: boolean; draw?: boolean };
export function matchXp(p: Played): [string, number][] {
  if (p.seconds < 45 || !(p.kills + p.assists + p.objectives)) return [];
  return ([['Participation', Math.min(120, Math.round(p.seconds / 6))], ['Éliminations', Math.min(450, p.kills * 15)], ['Assistances', Math.min(80, p.assists * 8)],
    ['Objectifs', Math.min(240, p.objectives * 40)], [p.won ? 'Victoire' : 'Égalité', p.won ? 100 : p.draw ? 50 : 0]] as [string, number][]).filter(l => l[1] > 0);
}

export type Career = { xp: number; stats: Partial<Record<Stat, number>>; unlocked: Record<string, number[]>; history: { level: number; at: number }[]; equipped: string; claimed: string[] };
export type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
export type Unlock = { id: string; name: string; tier: number };
const fresh = (): Career => ({ xp: 0, stats: {}, unlocked: {}, history: [], equipped: 'rank', claimed: [] });
const whole = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(1e9, Math.floor(v)) : 0;

export class Progression {
  data: Career = fresh(); failed = false;
  private listeners: (() => void)[] = [];
  // seedXp : expérience donnée à un joueur d'avant la carrière, pour qu'il ne perde aucun accès
  constructor(private store?: Store, private now = () => Date.now(), seedXp = 0) {
    const d = fresh();
    try {
      const raw = JSON.parse(store?.getItem(KEY) ?? 'null');
      if (raw && typeof raw === 'object') {
        d.xp = whole(raw.xp);
        for (const [k, v] of Object.entries(raw.stats ?? {})) d.stats[k as Stat] = whole(v);
        for (const [k, v] of Object.entries(raw.unlocked ?? {})) if (Array.isArray(v)) d.unlocked[k] = v.filter(Number.isFinite) as number[];
        if (Array.isArray(raw.history)) d.history = raw.history.filter((h: any) => Number.isFinite(h?.level) && Number.isFinite(h?.at)).slice(-60);
        if (typeof raw.equipped === 'string') d.equipped = raw.equipped;
        if (Array.isArray(raw.claimed)) d.claimed = raw.claimed.filter((s: unknown) => typeof s === 'string').slice(-100);
      } else d.xp = whole(seedXp);
    } catch { d.xp = whole(seedXp); }
    this.data = d;
    if (d.equipped && d.equipped !== 'rank' && !d.unlocked[d.equipped]?.length) d.equipped = 'rank';
  }
  onChange(fn: () => void) { this.listeners.push(fn); }
  save() { try { this.store?.setItem(KEY, JSON.stringify(this.data)); this.failed = !this.store; } catch { this.failed = true; } this.listeners.forEach(f => f()); }
  get level() { return levelOf(this.data.xp); }
  get rank() { return rankIndex(this.level); }
  get progress() { const n = this.level, from = xpFor(n), next = n >= MAX_LEVEL ? null : xpFor(n + 1); return { level: n, xp: this.data.xp, from, next, ratio: next === null ? 1 : (this.data.xp - from) / (next - from) }; }
  stat(s: Stat) { return this.data.stats[s] ?? 0; }
  tier(id: string) { return this.data.unlocked[id]?.length ?? 0; }
  // ajoute aux compteurs (bestStreak : on garde le maximum) et renvoie les titres nouvellement gagnés
  count(add: Partial<Record<Stat, number>>): Unlock[] {
    for (const [k, v] of Object.entries(add) as [Stat, number][]) if (v > 0) this.data.stats[k] = k === 'bestStreak' ? Math.max(this.stat(k), v) : this.stat(k) + v;
    const won: Unlock[] = [];
    for (const t of TITLES) {
      const dates = this.data.unlocked[t.id] ?? [], n = tierOf(t, this.stat(t.stat));
      if (n > dates.length) { while (dates.length < n) dates.push(this.now()); this.data.unlocked[t.id] = dates; won.push({ id: t.id, name: t.name, tier: n }); }
    }
    return won;
  }
  // expérience de fin de partie : une seule fois par partie
  gain(amount: number, key: string) {
    const n = whole(amount); if (!n || this.data.claimed.includes(key)) return { xp: 0, levels: [] as number[] };
    const before = this.level; this.data.xp += n; this.data.claimed = [...this.data.claimed, key].slice(-100);
    const levels: number[] = []; for (let l = before + 1; l <= this.level; l++) { levels.push(l); this.data.history.push({ level: l, at: this.now() }); }
    this.data.history = this.data.history.slice(-60); return { xp: n, levels };
  }
  // '' : aucun titre ; 'rank' : le grade ; sinon un titre obtenu
  equip(id: string) { if (id && id !== 'rank' && !this.tier(id)) return false; this.data.equipped = id; this.save(); return true; }
  // ce qui s'affiche au-dessus de la tête : le titre choisi (et son emblème), à défaut l'emblème du grade
  get tag() { const id = this.data.equipped; return { rank: this.rank, title: id, tier: id && id !== 'rank' ? this.tier(id) : 0 }; }
}
// texte du titre pour une étiquette reçue (validée) ; '' = pas de titre
export const tagText = (t: { rank: number; title: string }) => t.title === 'rank' ? RANKS[t.rank]?.[0] ?? '' : TITLES.find(x => x.id === t.title)?.name ?? '';
export const cleanTag = (v: any) => ({
  rank: Number.isInteger(v?.rank) && v.rank >= 0 && v.rank < RANKS.length ? v.rank as number : 0,
  title: v?.title === 'rank' || TITLES.some(x => x.id === v?.title) ? v.title as string : '',
  tier: Number.isInteger(v?.tier) && v.tier >= 0 && v.tier <= 6 ? v.tier as number : 0,
});
export type Tag = ReturnType<typeof cleanTag>;
