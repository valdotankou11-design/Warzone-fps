// SupplyManager : munitions, gilets, grenades, postes de ravitaillement (les soins restent dans healing.ts)
export type Kind = 'station' | 'ammo' | 'armor' | 'nade' | 'drop';
export type Item = { kind: Kind; x: number; z: number; charges: number; max: number; restock: number; wait: number };
export type Owner = { ammo(share: number): boolean; armor(points: number): boolean; grenades(n: number): boolean };
export const LABELS: Record<Kind, string> = { station: 'Ravitaillement', ammo: 'Caisse de munitions', armor: 'Gilet pare-balles', nade: 'Grenades', drop: 'Munitions au sol' };
export class SupplyManager {
  items: Item[] = [];
  add(kind: Kind, x: number, z: number, charges = 1, restock = 30) { const i = { kind, x, z, charges, max: charges, restock, wait: 0 }; this.items.push(i); return i; }
  // butin laissé par un ennemi : au plus 4 au sol, les emplacements sont réutilisés
  drop(x: number, z: number) {
    const free = this.items.find(i => i.kind === 'drop' && i.charges <= 0);
    if (free) { free.x = x; free.z = z; free.charges = 1; free.wait = 25; } else if (this.items.filter(i => i.kind === 'drop').length < 4) this.add('drop', x, z, 1, 0).wait = 25;
  }
  near(x: number, z: number, r = 2.5) { return this.items.find(i => i.kind !== 'drop' && i.charges > 0 && Math.hypot(i.x - x, i.z - z) < r); }
  // false : rien à donner, aucune charge consommée
  use(i: Item, o: Owner) {
    if (i.charges <= 0) return false;
    let got = false;
    if (i.kind === 'ammo' || i.kind === 'drop') got = o.ammo(i.kind === 'drop' ? .2 : .5);
    else if (i.kind === 'armor') got = o.armor(50);
    else if (i.kind === 'nade') got = o.grenades(2);
    else got = [o.ammo(1), o.armor(75), o.grenades(2)].some(Boolean);
    if (got && --i.charges <= 0) i.wait = i.kind === 'drop' ? 0 : i.restock;
    return got;
  }
  // butin au sol et grenades : ramassés en passant dessus tant qu'il reste de la place ; renvoie la caisse de grenades prise
  tick(dt: number, x: number, z: number, o?: Owner) {
    let picked: Item | undefined;
    for (const i of this.items) {
      if (i.kind === 'drop') {
        if (i.charges > 0 && (i.wait -= dt) <= 0) i.charges = 0;
        else if (i.charges > 0 && o && Math.hypot(i.x - x, i.z - z) < 1.3) this.use(i, o);
      } else if (i.charges <= 0) { if ((i.wait -= dt) <= 0) i.charges = i.max; }
      else if (i.kind === 'nade' && o && Math.hypot(i.x - x, i.z - z) < 1.3 && this.use(i, o)) picked = i;
    }
    return picked;
  }
  reset() { for (const i of this.items) { i.charges = i.kind === 'drop' ? 0 : i.max; i.wait = 0; } }
}
