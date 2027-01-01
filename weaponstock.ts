// Armes posées sur le terrain : emplacements fixes, armes abandonnées, réapparition. Sans rendu : testable seul.
import { weapons } from './config.ts';
import type { Loose } from './arsenal.ts';

export type Spot = { id: number; x: number; y: number; z: number; table: boolean };
export type Ground = Loose & Spot & { home: boolean; active: boolean; wait: number };
export const RESTOCK = 90, DROPPED_LIFE = 90;
const M4 = 4, MP5 = 5, SVD = 6, SPAS = 7, M249 = 8, DEAGLE = 9;
const at = (id: number, x: number, z: number, y = 0, table = true): Spot => ({ id, x, y, z, table });
// par numéro de map : toujours dans un bâtiment, un dépôt ou un poste (table ou caisse)
export const WEAPON_SPOTS: Spot[][] = [
  [at(M4, -24, -27), at(SVD, 24, -27.6, .9), at(MP5, -28.5, -6), at(M249, -28.5, 8), at(SPAS, -26, 27), at(DEAGLE, 8.6, 24)],
  [at(M4, -24, -23), at(SVD, 24, -25), at(M249, -25, 22), at(MP5, 23, 21), at(DEAGLE, 6, -30)],
  [at(SPAS, -24, -23), at(M4, 24, -25), at(MP5, -25, 22), at(M249, 23, 21), at(SVD, -6, 28)],
  [at(SVD, 24, -25), at(SPAS, -25, 22), at(M4, -18, -26), at(MP5, 18, 26), at(DEAGLE, -8, 8)],
  [at(M4, -24, -23), at(SVD, 24, -25), at(MP5, -25, 22), at(M249, 23, 21), at(DEAGLE, 7, 26)],
  [at(M4, -24, -23), at(SVD, 24, -25), at(M249, -25, 22), at(MP5, 23, 21), at(SPAS, -7, -26)],
  [at(SPAS, -23, 30), at(DEAGLE, 4, -32)],
];
const fresh = (s: Spot): Ground => ({ ...s, ammo: weapons[s.id].mag, res: weapons[s.id].res, home: true, active: true, wait: 0 });

export class WeaponStock {
  items: Ground[] = [];
  load(map: number | null) { this.items = map === null ? [] : (WEAPON_SPOTS[map] ?? []).map(fresh); }
  drop(w: Loose, x: number, y: number, z: number) { this.items.push({ ...w, x, y, z, table: false, home: false, active: true, wait: DROPPED_LIFE }); }
  take(i: Ground) { i.active = false; i.wait = i.home ? RESTOCK : 0; }
  near(x: number, y: number, z: number, r = 2.2) {
    let best: Ground | undefined, bd = r;
    for (const i of this.items) { const d = Math.hypot(i.x - x, i.z - z); if (i.active && d < bd && Math.abs(i.y - y) < 1.5) { best = i; bd = d; } }
    return best;
  }
  tick(dt: number) {
    for (const i of this.items) {
      if (i.active && !i.home && (i.wait -= dt) <= 0) i.active = false;
      else if (!i.active && i.home && (i.wait -= dt) <= 0) Object.assign(i, fresh(i));
    }
    this.items = this.items.filter(i => i.home || i.active);
  }
}
