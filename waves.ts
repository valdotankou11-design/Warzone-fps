// WaveManager : vagues progressives, jamais à côté du joueur
import type { EventManager } from './events';
export type Spot = { x: number; z: number };
export type Wave = { kinds: number[]; points: Spot[]; level: number; delay: number }; // un « kind » par soldat
export class WaveManager {
  index = -1; queue: number[] = []; wait = 0; done = false;
  private cool = 0;
  constructor(public waves: Wave[], private events: EventManager, private maxActive = 8, first = 4) { this.wait = first; }
  get total() { return this.waves.length; }
  // spawn renvoie false si aucun soldat n'est disponible (on réessaiera)
  update(dt: number, alive: number, player: Spot, spawn: (kind: number, at: Spot, level: number) => boolean, random = Math.random) {
    if (this.done) return;
    if (!this.queue.length && alive === 0) {
      if (this.wait <= 0) { // la vague en cours vient d'être repoussée
        this.events.emit('wave-cleared', { index: this.index + 1, total: this.total });
        if (this.index + 1 >= this.total) { this.done = true; return; }
        this.wait = this.waves[this.index].delay;
      }
      if ((this.wait -= dt) <= 0) {
        this.wait = 0; this.queue = [...this.waves[++this.index].kinds]; this.cool = 0;
        this.events.emit('wave-started', { index: this.index + 1, total: this.total });
      } else return;
    }
    if (this.queue.length && (this.cool -= dt) <= 0 && alive < this.maxActive) {
      const w = this.waves[this.index], d = (p: Spot) => Math.hypot(p.x - player.x, p.z - player.z);
      const far = w.points.filter(p => d(p) >= 18);
      const at = far.length ? far[Math.floor(random() * far.length)] : w.points.reduce((a, b) => (d(b) > d(a) ? b : a));
      if (spawn(this.queue[0], at, w.level)) { this.queue.shift(); this.cool = 1.2; } else this.cool = .5;
    }
  }
  get remaining() { return this.queue.length; }
}
