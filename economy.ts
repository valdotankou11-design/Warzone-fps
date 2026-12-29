// Portefeuille WARZONE CREDITS : solde, inventaire, tenue, historiques. Sans rendu : testable seul.
// Tout est local à l'appareil. Aucun avantage en ligne : l'équipement y est uniquement cosmétique.
import { ITEMS, FINISHES, getItem, getFinish, cleanOutfit, DEFAULT_OUTFIT, Outfit, Slot } from './catalog.ts';

export type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
export type Entry = { at: number; label: string; amount: number };
export type Wallet = { credits: number; earned: number; owned: string[]; finishes: string[]; outfit: Outfit; rewards: Entry[]; purchases: Entry[]; claimed: string[] };
export const KEY = 'wz-wallet';
export const START_CREDITS = 300;
export const LEVELS = [0, 600, 1800, 3600, 6000, 9000, 13000]; // crédits gagnés au total
const FREE_ITEMS = ITEMS.filter(i => !i.price).map(i => i.id), FREE_FINISHES = FINISHES.filter(f => !f.price).map(f => f.id);

const fresh = (): Wallet => ({ credits: START_CREDITS, earned: 0, owned: [...FREE_ITEMS], finishes: [...FREE_FINISHES], outfit: cleanOutfit(DEFAULT_OUTFIT), rewards: [], purchases: [], claimed: [] });
const whole = (v: unknown, d: number) => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(1e7, Math.floor(v)) : d;
const entries = (v: unknown) => Array.isArray(v) ? v.filter(e => e && typeof e.label === 'string' && Number.isFinite(e.amount) && Number.isFinite(e.at)).slice(0, 30) as Entry[] : [];
const strings = (v: unknown) => Array.isArray(v) ? v.filter(s => typeof s === 'string') as string[] : [];

export type Result = { ok: true } | { ok: false; error: string };
export class Economy {
  wallet: Wallet = fresh();
  private listeners: (() => void)[] = [];
  constructor(private store?: Store, private now = () => Date.now()) { this.load(); }
  load() {
    const w = fresh();
    try {
      const raw = JSON.parse(this.store?.getItem(KEY) ?? 'null');
      if (raw && typeof raw === 'object') {
        w.credits = whole(raw.credits, w.credits); w.earned = whole(raw.earned, 0);
        w.owned = [...new Set([...FREE_ITEMS, ...strings(raw.owned).filter(id => getItem(id))])];
        w.finishes = [...new Set([...FREE_FINISHES, ...strings(raw.finishes).filter(id => getFinish(id))])];
        w.outfit = cleanOutfit(raw.outfit); w.rewards = entries(raw.rewards); w.purchases = entries(raw.purchases); w.claimed = strings(raw.claimed).slice(-100);
      }
    } catch { /* sauvegarde illisible : on repart du portefeuille neuf */ }
    this.wallet = w;
  }
  onChange(fn: () => void) { this.listeners.push(fn); }
  private changed() { this.listeners.forEach(f => f()); }
  // écrit une copie ; l'état en mémoire ne change que si l'écriture a réussi
  private commit(next: Wallet) {
    try { if (!this.store) return false; this.store.setItem(KEY, JSON.stringify(next)); } catch { return false; }
    this.wallet = next; this.changed(); return true;
  }
  private copy(): Wallet { return JSON.parse(JSON.stringify(this.wallet)); }

  // le niveau d'accès à la boutique peut venir de la carrière du joueur
  private gate?: () => number;
  useLevel(fn: () => number) { this.gate = fn; this.changed(); }
  get level() { if (this.gate) return this.gate(); let n = 1; while (n < LEVELS.length && this.wallet.earned >= LEVELS[n]) n++; return n; }
  // progression dans le niveau courant ; next = null au niveau maximal
  get progress() { const n = this.level, from = LEVELS[n - 1], next = LEVELS[n] ?? null; return { level: n, from, next, ratio: next === null ? 1 : (this.wallet.earned - from) / (next - from) }; }
  owns(id: string) { return this.wallet.owned.includes(id); }
  ownsFinish(id: string) { return this.wallet.finishes.includes(id); }
  state(id: string): 'owned' | 'locked' | 'available' { return this.owns(id) ? 'owned' : (getItem(id)?.level ?? 1) > this.level ? 'locked' : 'available'; }

  // key : identifiant unique d'une récompense (une même partie ne paie jamais deux fois)
  award(amount: number, label: string, key?: string) {
    const n = Math.floor(amount);
    if (!(n > 0) || (key && this.wallet.claimed.includes(key))) return 0;
    const w = this.copy();
    w.credits += n; w.earned += n; w.rewards.unshift({ at: this.now(), label, amount: n }); w.rewards.length = Math.min(30, w.rewards.length);
    if (key) w.claimed = [...w.claimed, key].slice(-100);
    return this.commit(w) ? n : 0;
  }
  private pay(price: number, label: string, add: (w: Wallet) => void): Result {
    if (this.wallet.credits < price) return { ok: false, error: `Crédits insuffisants : il manque ${price - this.wallet.credits}.` };
    const w = this.copy();
    w.credits -= price; add(w); w.purchases.unshift({ at: this.now(), label, amount: price }); w.purchases.length = Math.min(30, w.purchases.length);
    return this.commit(w) ? { ok: true } : { ok: false, error: 'Achat non enregistré (stockage indisponible) : rien n’a été débité.' };
  }
  // article offert (récompense de campagne) ; false s'il était déjà possédé
  gift(id: string) { return !!getItem(id) && !this.owns(id) && this.commit({ ...this.wallet, owned: [...this.wallet.owned, id] }); }
  buy(id: string): Result {
    const item = getItem(id);
    if (!item) return { ok: false, error: 'Article inconnu.' };
    if (this.owns(id)) return { ok: false, error: 'Vous possédez déjà cet article.' };
    if (item.level > this.level) return { ok: false, error: `Article débloqué au niveau ${item.level}.` };
    return this.pay(item.price, item.name, w => w.owned.push(id));
  }
  buyFinish(id: string): Result {
    const f = getFinish(id);
    if (!f) return { ok: false, error: 'Finition inconnue.' };
    if (this.ownsFinish(id)) return { ok: false, error: 'Vous possédez déjà cette finition.' };
    return this.pay(f.price, `Finition ${f.name}`, w => w.finishes.push(id));
  }
  equip(slot: Slot, id: string, finish = this.wallet.outfit[slot].finish): Result {
    if (getItem(id)?.slot !== slot || !this.owns(id)) return { ok: false, error: 'Article non possédé.' };
    if (!this.ownsFinish(finish)) return { ok: false, error: 'Finition non possédée.' };
    const w = this.copy(); w.outfit[slot] = { id, finish };
    return this.commit(w) ? { ok: true } : { ok: false, error: 'Impossible d’enregistrer la tenue sur cet appareil.' };
  }
}

// ───── Barème des récompenses ─────
export type Played = { seconds: number; kills: number; assists: number; objectives: number; won: boolean; draw?: boolean };
// Une partie sans participation (ni action, ni durée) ne rapporte rien.
export function matchReward(p: Played): { total: number; lines: [string, number][] } {
  const actions = p.kills + p.assists + p.objectives;
  if (p.seconds < 45 || !actions) return { total: 0, lines: [] };
  // barème volontairement modeste : un équipement se mérite sur plusieurs parties
  const lines: [string, number][] = [
    ['Participation', Math.min(25, Math.round(p.seconds / 20))],
    ['Éliminations', Math.min(50, p.kills * 2)],
    ['Assistances', Math.min(12, p.assists)],
    ['Objectifs', Math.min(40, p.objectives * 8)],
    [p.won ? 'Victoire' : 'Égalité', p.won ? 30 : p.draw ? 12 : 0],
  ];
  const kept = lines.filter(l => l[1] > 0);
  return { total: kept.reduce((n, l) => n + l[1], 0), lines: kept };
}
