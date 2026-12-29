// Maîtrise par arme : progression très lente, bonus de dégâts minime et plafonné. Sans rendu : testable seul.
import { weapons } from './config.ts';

export const MASTERY_MAX = 10;
export const MASTERY_XP = [0, 150, 500, 1200, 2500, 4500, 8000, 13000, 20000, 29000, 40000];
export const MATCH_CAP = 400;        // gain maximal par arme et par partie
export const BONUS_PER_LEVEL = .005; // +0,5 % de dégâts par niveau, +5 % au maximum
export const KEY = 'wz-mastery';
export const masteryLevel = (xp: number) => MASTERY_XP.reduce((l, min, i) => xp >= min ? i : l, 0);
export const damageBonus = (level: number) => Math.max(0, Math.min(MASTERY_MAX, level)) * BONUS_PER_LEVEL;

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
type Pending = { damage: number; kills: number; heads: number; shots: number; hits: number };
export type Gain = { name: string; xp: number; level: number; up: boolean };

export class Mastery {
  data: Record<string, { xp: number; kills: number }> = {}; private pending = new Map<string, Pending>();
  constructor(private store?: Store) {
    try {
      const raw = JSON.parse(store?.getItem(KEY) ?? 'null') ?? {};
      for (const w of weapons) { const v = raw[w.name]; if (v && Number.isFinite(v.xp) && v.xp > 0) this.data[w.name] = { xp: Math.floor(v.xp), kills: Number.isFinite(v.kills) && v.kills > 0 ? Math.floor(v.kills) : 0 }; }
    } catch { /* sauvegarde illisible : on repart de zéro */ }
  }
  xp(name: string) { return this.data[name]?.xp ?? 0; }
  kills(name: string) { return this.data[name]?.kills ?? 0; }
  level(name: string) { return masteryLevel(this.xp(name)); }
  bonus(name: string) { return damageBonus(this.level(name)); }
  progress(name: string) { const l = this.level(name), from = MASTERY_XP[l], next = l >= MASTERY_MAX ? null : MASTERY_XP[l + 1]; return { level: l, xp: this.xp(name), from, next, ratio: next === null ? 1 : (this.xp(name) - from) / (next - from) }; }
  private of(name: string) { let p = this.pending.get(name); if (!p) this.pending.set(name, p = { damage: 0, kills: 0, heads: 0, shots: 0, hits: 0 }); return p; }
  shot(name: string, hit: boolean) { const p = this.of(name); p.shots++; if (hit) p.hits++; }
  // dealt : points de vie réellement retirés à un adversaire vivant
  damage(name: string, dealt: number, killed: boolean, head: boolean) {
    if (!weapons.some(w => w.name === name) || dealt <= 0) return;
    const p = this.of(name); p.damage += Math.min(100, dealt); if (killed) { p.kills++; if (head) p.heads++; }
  }
  // éliminations en ligne, comptées par le serveur
  online(kills: Record<string, number>) { for (const [name, n] of Object.entries(kills)) if (weapons.some(w => w.name === name) && n > 0) { const p = this.of(name); p.kills += n; p.damage += n * 100; } }
  discard() { this.pending.clear(); }
  // fin de partie : élimination 10, tête +5, 1 point par 25 dégâts, précision jusqu'à +20 %
  commit(): Gain[] {
    const out: Gain[] = [];
    for (const [name, p] of this.pending) {
      let xp = p.kills * 10 + p.heads * 5 + p.damage / 25;
      if (p.shots >= 20) xp *= 1 + Math.min(.2, p.hits / p.shots * .4);
      xp = Math.min(MATCH_CAP, Math.floor(xp)); if (!xp) continue;
      const before = this.level(name), d = this.data[name] ??= { xp: 0, kills: 0 }; d.xp += xp; d.kills += p.kills;
      out.push({ name, xp, level: this.level(name), up: this.level(name) > before });
    }
    this.pending.clear();
    if (out.length) try { this.store?.setItem(KEY, JSON.stringify(this.data)); } catch { /* stockage plein ou interdit */ }
    return out;
  }
}
export const mastery = new Mastery((() => { try { return localStorage; } catch { return undefined; } })());
