// DefenseManager : protéger une installation contre des vagues
import { applyDamage, Damageable } from './damage';
import type { EventManager } from './events';
import { WaveManager, Wave, Spot } from './waves';
export class DefenseManager {
  waves: WaveManager; threats = 0;
  private tick = 0; private warned = 0;
  constructor(public id: string, public post: Damageable, public at: Spot, public r: number, waves: Wave[], private events: EventManager) {
    this.waves = new WaveManager(waves, events);
  }
  get integrity() { return this.post.health.ratio; }
  get lost() { return this.post.health.dead; }
  get won() { return this.waves.done && !this.lost; }
  update(dt: number, enemies: Spot[], player: Spot, spawn: Parameters<WaveManager['update']>[3]) {
    if (this.lost || this.won) return;
    this.waves.update(dt, enemies.length, player, spawn);
    this.threats = enemies.filter(e => Math.hypot(e.x - this.at.x, e.z - this.at.z) <= this.r).length;
    this.warned -= dt;
    if (!this.threats) { this.tick = 0; return; }
    if ((this.tick += dt) < 1) return;
    this.tick -= 1;
    applyDamage({ source: { name: 'Sapeurs ennemis' }, target: this.post, amount: Math.min(3, this.threats) * 2.5, type: 'explosion', point: { x: this.at.x, y: 1, z: this.at.z } });
    if (this.warned <= 0) { this.warned = 8; this.events.emit('installation-attacked', { id: this.id, hostile: false }); }
    if (this.lost) this.events.emit('installation-destroyed', { id: this.id, hostile: false });
  }
}
