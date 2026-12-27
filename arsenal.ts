// WeaponSystem + munitions, sans rendu : réutilisable par le joueur ou un bot
import { weapons } from './config';
export class Arsenal {
  i = 0; start = 0; bonus = 0; ammo: number[] = []; res: number[] = []; cool = 0; reloading = 0; switching = 0;
  constructor() { this.reset(); }
  get w() { return weapons[this.i]; }
  reset() { this.ammo = weapons.map(w => w.mag); this.res = weapons.map((_, i) => this.maxRes(i)); this.cool = this.reloading = this.switching = 0; this.i = this.start; }
  // réserve maximale, sacs et pochettes compris
  maxRes(i: number) { return Math.ceil(weapons[i].res * (1 + this.bonus)); }
  // share = fraction de la réserve maximale ; false si tout est déjà plein
  refill(share = 1) {
    let got = false;
    this.res = this.res.map((n, i) => { const v = Math.min(this.maxRes(i), n + Math.ceil(this.maxRes(i) * share)); if (v > n) got = true; return v; });
    return got;
  }
  select(n: number) { n = (n + weapons.length) % weapons.length; if (n === this.i) return; this.i = n; this.reloading = 0; this.switching = .35; }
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
