// RespawnManager : compte à rebours, demande unique et choix du point de réapparition
import type { PlayerStateManager } from './playerstate';
export type Spot = { x: number; z: number };
export class RespawnManager {
  timer = 0; protection = 0;
  private fade = 0;
  constructor(private state: PlayerStateManager, private cfg: { respawnDelay: number; transition: number; protection: number }, private onRespawn: () => void) {}
  get allowed() { return this.state.state === 'DEAD' && this.timer <= 0; }
  start() { this.timer = this.cfg.respawnDelay; this.protection = 0; }
  // sans effet si déjà demandé, trop tôt ou joueur vivant
  request() { if (!this.allowed || !this.state.to('RESPAWNING')) return false; this.fade = this.cfg.transition; return true; }
  tick(dt: number) {
    this.protection = Math.max(0, this.protection - dt);
    if (this.state.state === 'DEAD') this.timer = Math.max(0, this.timer - dt);
    else if (this.state.state === 'RESPAWNING' && (this.fade -= dt) <= 0) {
      this.onRespawn(); this.state.to('ALIVE'); this.protection = this.cfg.protection;
    }
  }
  reset() { this.timer = this.protection = this.fade = 0; }
}
// meilleur point libre : loin des ennemis, hors de leur ligne de vue, pas là où l'on vient de mourir
export function chooseSpawn(points: Spot[], enemies: Spot[], free: (p: Spot) => boolean, sees: (e: Spot, p: Spot) => boolean, death?: Spot, random = Math.random) {
  const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
  let best = points[0], top = -Infinity;
  for (const p of points) {
    if (!free(p)) continue;
    let score = Math.min(60, ...enemies.map(e => dist(e, p))) + random() * 4;
    score -= enemies.filter(e => dist(e, p) < 45 && sees(e, p)).length * 25;
    if (enemies.some(e => dist(e, p) < 12)) score -= 100;
    if (death && dist(death, p) < 15) score -= 20;
    if (score > top) { top = score; best = p; }
  }
  return best;
}
