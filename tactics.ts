// Mémoire tactique des soldats hostiles au joueur, valable le temps d'une partie (aucune dépendance au rendu).
// Ce qui est observé (positions, pertes, grenades) change les décisions : ce n'est pas un modèle entraîné.
export type Point = { x: number; z: number };
export type Role = 'assaut' | 'couvre' | 'contourne';
export type Member = Point & { kind: number; state: string; role: Role; side: number; known: Point | null };

const CELL = 4, N = 21;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const idx = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v + 42) / CELL)));
const cell = (p: Point) => idx(p.z) * N + idx(p.x);

export class TacticalMemory {
  private danger = new Float32Array(N * N); private presence = new Float32Array(N * N);
  private perches: (Point & { w: number })[] = []; private losses: (Point & { t: number })[] = [];
  private anchor: Point = { x: 1e9, z: 0 }; private still = 0; private decay = 5; private plan = 0;
  time = 0; grenades = 0; rear = 0;

  reset() { this.danger.fill(0); this.presence.fill(0); this.perches = []; this.losses = []; this.anchor = { x: 1e9, z: 0 }; this.still = this.time = this.grenades = this.rear = this.plan = 0; this.decay = 5; }
  // les souvenirs s'estompent : un joueur qui change d'habitude n'est pas attendu éternellement
  tick(dt: number) {
    this.time += dt; if ((this.decay -= dt) > 0) return; this.decay = 5;
    for (let i = 0; i < N * N; i++) { this.danger[i] *= .93; this.presence[i] *= .93; }
    for (const p of this.perches) p.w *= .93;
    this.grenades *= .93; this.rear *= .93;
    this.perches = this.perches.filter(p => p.w > .3); this.losses = this.losses.filter(l => this.time - l.t < 30);
  }
  // le joueur est vu pendant dt secondes à cet endroit
  seen(p: Point, dt: number) {
    this.presence[cell(p)] += dt;
    if (dist(p, this.anchor) < 3) this.still += dt; else { this.anchor = { x: p.x, z: p.z }; this.still = 0; }
  }
  // le joueur s'accroche à une position depuis un moment
  get entrenched() { return this.still > 4; }
  // un soldat tombe : sa position devient dangereuse, celle du tireur est retenue
  death(victim: Point, shooter: Point, fromBehind: boolean) {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) this.danger[cell({ x: victim.x + dx * CELL, z: victim.z + dz * CELL })] += dx || dz ? .35 : 1;
    const known = this.perches.find(p => dist(p, shooter) < 3);
    if (known) known.w += 1; else this.perches.push({ x: shooter.x, z: shooter.z, w: 1 });
    this.losses.push({ x: victim.x, z: victim.z, t: this.time });
    if (fromBehind) this.rear++;
  }
  grenade() { this.grenades++; }
  dangerAt(p: Point) { return this.danger[cell(p)]; }
  get dangerous() { return this.losses.length > 0 || this.perches.length > 0; }
  // position d'où le joueur a abattu plusieurs soldats (une fenêtre, un toit…)
  perch(): Point | null { let best: (Point & { w: number }) | null = null; for (const p of this.perches) if (p.w >= 1.8 && (!best || p.w > best.w)) best = p; return best; }
  // passage ou zone où le joueur revient le plus
  hotspot(): Point | null {
    let best = -1, v = 4; for (let i = 0; i < N * N; i++) if (this.presence[i] > v) v = this.presence[i], best = i;
    return best < 0 ? null : { x: (best % N) * CELL - 40, z: Math.floor(best / N) * CELL - 40 };
  }
  get spacing() { return 1.2 + Math.min(3, this.grenades) * .9; }
  get watchRear() { return this.rear >= 1.6; }
  lossesNear(p: Point, r = 15, age = 12) { return this.losses.filter(l => this.time - l.t < age && dist(l, p) < r).length; }

  // répartit les rôles entre les soldats engagés, au plus une fois par seconde
  coordinate(squad: readonly Member[], target: Point, smart: number) {
    if (this.time < this.plan) return; this.plan = this.time + 1;
    const engaged = squad.filter(m => m.state !== 'mort' && m.state !== 'patrouille' && m.known && dist(m, target) < 45).sort((a, b) => dist(a, target) - dist(b, target));
    if (!engaged.length) return;
    // contournement : si le joueur est retranché (ou à partir de trois soldats), et seulement si l'IA est assez habile
    let flankers = smart >= .8 && (this.entrenched || engaged.length >= 3) ? Math.min(2, Math.max(1, Math.floor(engaged.length / 2))) : 0;
    // les rôles tiennent dans la durée : un soldat parti contourner va au bout de sa manœuvre
    const already = engaged.filter(m => m.role === 'contourne').slice(0, flankers); flankers -= already.length;
    for (const m of engaged) if (!already.includes(m)) m.role = m.kind === 2 || m.kind === 3 ? 'couvre' : 'assaut';
    const mean = Math.atan2(engaged.reduce((n, m) => n + m.x, 0) / engaged.length - target.x, engaged.reduce((n, m) => n + m.z, 0) / engaged.length - target.z);
    for (let i = engaged.length - 1, taken = already.length ? already[0].side : 0; i >= 0 && flankers; i--) {
      const m = engaged[i]; if (m.kind === 2 || already.includes(m)) continue;
      // du côté où il se trouve déjà, sauf si ce côté est pris
      const a = Math.atan2(m.x - target.x, m.z - target.z) - mean;
      m.side = taken ? -taken : Math.sin(a) < 0 ? -1 : 1; taken = m.side; m.role = 'contourne'; flankers--;
    }
    // quelqu'un doit fixer le joueur pendant que les autres bougent
    if (engaged.length > 1 && !engaged.some(m => m.role === 'couvre')) { const m = engaged.find(x => x.role === 'assaut') ?? engaged[0]; m.role = 'couvre'; }
  }
}
export const memory = new TacticalMemory();
