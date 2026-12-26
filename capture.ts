// CaptureZone : contrôle d'une zone par équipe, sans rendu
import type { EventManager, Team } from './events';
export type Presence = Record<Team, number>;
export class CaptureZone {
  progress = 0; contested = false; owner: Team;
  private capturing = false;
  constructor(public x: number, public z: number, public r: number, public duration: number, private events: EventManager, public attacker: Team = 'alpha') {
    this.owner = attacker === 'alpha' ? 'enemy' : 'alpha';
  }
  has(p: { x: number; z: number }) { return Math.hypot(p.x - this.x, p.z - this.z) <= this.r; }
  get done() { return this.owner === this.attacker; }
  update(dt: number, n: Presence) {
    if (this.done) return;
    const atk = n[this.attacker], def = n[this.owner], contested = atk > 0 && def > 0, capturing = atk > 0 && !def;
    if (contested && !this.contested) this.events.emit('zone-contested', { x: this.x, z: this.z });
    if (capturing && !this.capturing) this.events.emit('zone-capturing', { x: this.x, z: this.z, team: this.attacker });
    this.contested = contested; this.capturing = capturing;
    if (capturing) this.progress = Math.min(1, this.progress + dt / this.duration);
    else if (!contested) this.progress = Math.max(0, this.progress - dt / this.duration * (def ? 1 : .25)); // reprise par l'ennemi
    if (this.progress >= 1) { this.owner = this.attacker; this.contested = false; this.events.emit('zone-captured', { x: this.x, z: this.z, team: this.owner }); }
  }
}
