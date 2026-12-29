// WeaponSystem + munitions, sans rendu : réutilisable par le joueur ou un bot
import { weapons, BASE_WEAPONS, CARRY_SLOTS } from './config.ts';
export type Loose = { id: number; ammo: number; res: number };
export class Arsenal {
  // i : arme en main (numéro dans la liste des armes) ; carried : armes transportées, dans l'ordre des emplacements
  i = 0; start = 0; bonus = 0; extra = 0; ammo: number[] = []; res: number[] = []; carried: number[] = []; cool = 0; reloading = 0; switching = 0;
  constructor() { this.reset(); }
  get w() { return weapons[this.i]; }
  get slots() { return CARRY_SLOTS + this.extra; }
  get full() { return this.carried.length >= this.slots; }
  reset() { this.ammo = weapons.map(w => w.mag); this.res = weapons.map((_, i) => this.maxRes(i)); this.carried = weapons.slice(0, BASE_WEAPONS).map((_, i) => i); this.cool = this.reloading = this.switching = 0; this.i = this.start; }
  // réserve maximale, sacs et pochettes compris
  maxRes(i: number) { return Math.ceil(weapons[i].res * (1 + this.bonus)); }
  // share = fraction de la réserve maximale ; false si tout est déjà plein
  refill(share = 1) {
    let got = false;
    for (const i of this.carried) { const v = Math.min(this.maxRes(i), this.res[i] + Math.ceil(this.maxRes(i) * share)); if (v > this.res[i]) { this.res[i] = v; got = true; } }
    return got;
  }
  // partage : réserve d'un calibre donné parmi les armes transportées
  shareable(ammo: string) { return this.carried.reduce((n, i) => n + (weapons[i].ammo === ammo ? this.res[i] : 0), 0); }
  spend(ammo: string, n: number) { for (const i of this.carried) if (weapons[i].ammo === ammo) { const d = Math.min(n, this.res[i]); this.res[i] -= d; n -= d; } }
  private hold(id: number) { this.i = id; this.reloading = 0; this.switching = .35; }
  // n : emplacement (0 = premier)
  select(n: number) { const id = this.carried[(n + this.carried.length) % this.carried.length]; if (id !== undefined && id !== this.i) this.hold(id); }
  cycle() { this.select(this.carried.indexOf(this.i) + 1); }
  // ramassage : arme déjà portée = munitions seulement ; sinon emplacement libre, ou remplacement obligatoire
  take(item: Loose, replace?: number): { ok: boolean; dropped?: Loose } {
    const id = item.id;
    if (this.carried.includes(id)) {
      const got = Math.min(item.ammo + item.res, this.maxRes(id) - this.res[id]);
      if (got <= 0) return { ok: false };
      this.res[id] += got; return { ok: true };
    }
    let dropped: Loose | undefined;
    if (replace !== undefined) {
      const at = this.carried.indexOf(replace); if (at < 0) return { ok: false };
      dropped = { id: replace, ammo: this.ammo[replace], res: this.res[replace] }; this.carried[at] = id;
    } else if (this.full) return { ok: false }; else this.carried.push(id);
    this.ammo[id] = Math.min(item.ammo, weapons[id].mag); this.res[id] = Math.min(item.res, this.maxRes(id)); this.hold(id);
    return { ok: true, dropped };
  }
  reload() { if (this.reloading > 0 || !this.res[this.i] || this.ammo[this.i] >= this.w.mag) return false; this.reloading = this.w.rel; return true; }
  fire(): 'shot' | 'empty' | 'wait' {
    if (this.cool > 0 || this.reloading > 0 || this.switching > 0) return 'wait';
    if (!this.ammo[this.i]) return 'empty';
    this.ammo[this.i]--; this.cool = this.w.rate; return 'shot';
  }
  tick(dt: number) {
    this.cool -= dt; this.switching = Math.max(0, this.switching - dt);
    if (this.reloading > 0 && (this.reloading -= dt) <= 0) { const n = Math.min(this.w.mag - this.ammo[this.i], this.res[this.i]); this.ammo[this.i] += n; this.res[this.i] -= n; }
  }
}
