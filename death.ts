// DeathSystem : une seule mort par vie, compteur et auteur
import type { PlayerStateManager } from './playerstate';
import type { RespawnManager } from './respawn';
export class DeathSystem {
  deaths = 0; killer = '';
  constructor(private state: PlayerStateManager, private respawn: RespawnManager, private maxDeaths: number) {}
  get final() { return this.deaths >= this.maxDeaths; }
  die(killer: string) {
    if (!this.state.to('DEAD')) return false;
    this.deaths++; this.killer = killer; this.respawn.start();
    return true;
  }
  reset() { this.deaths = 0; this.killer = ''; }
}
