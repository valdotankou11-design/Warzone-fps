// HealingSystem : trousses aujourd'hui, caisses médicales et ravitaillements demain (charges, restock)
import type { Health } from './health';
export type Healer = { x: number; z: number; amount: number; charges: number; max: number; restock: number; wait: number };
export class HealingSystem {
  items: Healer[] = [];
  add(x: number, z: number, o: { amount: number; charges: number; restock: number }) {
    const h = { x, z, amount: o.amount, charges: o.charges, max: o.charges, restock: o.restock, wait: 0 }; this.items.push(h); return h;
  }
  near(x: number, z: number, r = 2) { return this.items.find(h => h.charges > 0 && Math.hypot(h.x - x, h.z - z) < r); }
  // renvoie les PV rendus ; aucune charge consommée si la santé est déjà pleine
  use(h: Healer, target: Health) {
    if (h.charges <= 0) return 0;
    const n = target.heal(h.amount);
    if (n > 0 && --h.charges <= 0) h.wait = h.restock;
    return n;
  }
  // ramassage : la trousse passe dans le sac, sans soigner
  take(h: Healer) { if (h.charges <= 0) return false; if (--h.charges <= 0) h.wait = h.restock; return true; }
  tick(dt: number) { for (const h of this.items) if (h.charges <= 0 && (h.wait -= dt) <= 0) h.charges = h.max; }
  reset() { for (const h of this.items) { h.charges = h.max; h.wait = 0; } }
}
