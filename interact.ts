// Interactions contextuelles : registre réutilisable (personnages, documents, portes, terminaux…).
export type Interactable = {
  id: string; x: number; z: number; reach: number;
  label(): string | null;          // null : rien à proposer (absent ou déjà fait)
  blocked?(): string | null;       // condition non remplie : explique pourquoi
  act(): void;
};
export class Interactions {
  private list: Interactable[] = [];
  add(i: Interactable) { this.list = this.list.filter(o => o.id !== i.id); this.list.push(i); }
  clear() { this.list = []; }
  // le plus proche à portée, devant le joueur (yaw : 0 regarde vers -z)
  nearest(x: number, z: number, yaw: number) {
    let best: Interactable | undefined, bd = Infinity;
    for (const i of this.list) {
      const dx = i.x - x, dz = i.z - z, d = Math.hypot(dx, dz);
      if (d > i.reach || d >= bd || i.label() === null) continue;
      if (d > .9 && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d < .35) continue;
      best = i; bd = d;
    }
    return best;
  }
  use(x: number, z: number, yaw: number): { ok: boolean; why?: string } {
    const i = this.nearest(x, z, yaw); if (!i) return { ok: false };
    const why = i.blocked?.(); if (why) return { ok: false, why };
    i.act(); return { ok: true };
  }
}
