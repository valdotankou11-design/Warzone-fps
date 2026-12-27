// RewardManager : récompenses de mission et progression sauvegardée
import type { Reward } from './missiondata';
export type Profile = { completed: string[]; perks: string[]; points: number; best: Record<string, number> };
export type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
export class RewardManager {
  profile: Profile = { completed: [], perks: [], points: 0, best: {} };
  constructor(private store?: Store) {
    try { Object.assign(this.profile, JSON.parse(store?.getItem('wz-profile') ?? '{}')); } catch { /* sauvegarde illisible */ }
  }
  has(perk: string) { return this.profile.perks.includes(perk); }
  // mémorise que la prime en crédits d'une mission a été versée une première fois
  paid(id: string) { const p = this.profile; if (p.completed.includes(`paid-${id}`)) return; p.completed.push(`paid-${id}`); try { this.store?.setItem('wz-profile', JSON.stringify(p)); } catch { /* stockage indisponible */ } }
  // récompense entière la première fois, 25 % en rejouant
  grant(id: string, r: Reward, score: number) {
    const p = this.profile, first = !p.completed.includes(id), points = first ? r.points : Math.round(r.points / 4);
    if (first) p.completed.push(id);
    if (r.perk && !this.has(r.perk)) p.perks.push(r.perk);
    p.points += points; p.best[id] = Math.max(p.best[id] ?? 0, score + points);
    try { this.store?.setItem('wz-profile', JSON.stringify(p)); } catch { /* stockage indisponible */ }
    return { points, first, label: first ? r.label : 'déjà obtenue' };
  }
}
