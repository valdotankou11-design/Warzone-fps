// Grenade tenue en main : on l'équipe, on tire la goupille (la mèche part), on vise en maintenant,
// on lâche. Aucun compte à rebours affiché : seuls des bips de plus en plus rapprochés.
export const NADE = { fuse: 4, charge: 1.1, speed: [7, 22] as const, lift: 3.5, gravity: 15, swing: .42 };
export type Phase = 'none' | 'held' | 'armed' | 'throwing';
export type HandEvent = { beep?: number; boom?: boolean; released?: boolean };
type V = { x: number; y: number; z: number };

// intervalle entre deux bips : large au début, quasi continu à la fin
export const beepGap = (left: number) => .07 + .78 * Math.max(0, left / NADE.fuse) ** 1.6;

export class GrenadeHand {
  phase: Phase = 'none'; fuse = 0; power = 0; charging = false; since = 9; swing = 0; private beep = 0;
  get holding() { return this.phase !== 'none'; }
  equip() { if (this.phase !== 'none') return false; this.phase = 'held'; this.since = this.power = 0; this.charging = false; return true; }
  // ranger : possible tant que la goupille est en place
  stow() { if (this.phase !== 'held') return false; this.phase = 'none'; return true; }
  pin() { if (this.phase !== 'held' || this.since < .2) return false; this.phase = 'armed'; this.fuse = NADE.fuse; this.since = this.beep = 0; return true; }
  press() { if (this.phase !== 'armed' || this.since < .25) return; this.charging = true; this.power = 0; }
  // renvoie la force du lancer (0 à 1), ou null s'il n'y a rien à lancer
  release(): number | null {
    if (this.phase !== 'armed' || !this.charging) return null;
    this.phase = 'throwing'; this.charging = false; this.swing = 0; return this.power;
  }
  reset() { this.phase = 'none'; this.charging = false; this.power = this.fuse = 0; }
  tick(dt: number): HandEvent {
    const out: HandEvent = {}; this.since += dt;
    if (this.phase === 'armed') {
      this.fuse -= dt;
      if (this.charging) this.power = Math.min(1, this.power + dt / NADE.charge);
      if (this.fuse <= 0) { this.reset(); return { boom: true }; } // gardée trop longtemps
      if ((this.beep -= dt) <= 0) { this.beep = beepGap(this.fuse); out.beep = 1 - this.fuse / NADE.fuse; }
    } else if (this.phase === 'throwing' && (this.swing += dt) >= NADE.swing) { this.phase = 'none'; out.released = true; }
    return out;
  }
}
// vitesse de départ dans la direction visée
export function launch(dir: V, power: number): V {
  const s = NADE.speed[0] + (NADE.speed[1] - NADE.speed[0]) * power;
  return { x: dir.x * s, y: dir.y * s + NADE.lift, z: dir.z * s };
}
// un pas de vol, commun au vol réel et à la trajectoire affichée : rebond amorti sur le sol et les volumes
export function flyStep(p: V, v: V, dt: number, blocked: (p: V) => boolean): boolean {
  v.y -= NADE.gravity * dt;
  const n = { x: p.x + v.x * dt, y: p.y + v.y * dt, z: p.z + v.z * dt };
  if (n.y < .1 || blocked(n)) { v.x *= -.35; v.y *= -.35; v.z *= -.35; return true; }
  p.x = n.x; p.y = n.y; p.z = n.z; return false;
}
// points de la trajectoire prévue jusqu'au deuxième choc ou à l'explosion
export function predict(from: V, velocity: V, fuse: number, blocked: (p: V) => boolean) {
  const p = { ...from }, v = { ...velocity }, points: V[] = []; let hits = 0;
  for (let t = 0, i = 0; t < Math.min(fuse, 2.6) && hits < 2; t += 1 / 60, i++) { if (flyStep(p, v, 1 / 60, blocked)) hits++; if (i % 3 === 0) points.push({ ...p }); }
  points.push({ ...p }); return points;
}
