// PlayerStateManager : ALIVE → TAKING_DAMAGE → DEAD → RESPAWNING → ALIVE
export type PlayerState = 'ALIVE' | 'TAKING_DAMAGE' | 'DEAD' | 'RESPAWNING';
const ALLOWED: Record<PlayerState, PlayerState[]> = {
  ALIVE: ['TAKING_DAMAGE', 'DEAD'],
  TAKING_DAMAGE: ['TAKING_DAMAGE', 'ALIVE', 'DEAD'],
  DEAD: ['RESPAWNING'],
  RESPAWNING: ['ALIVE'],
};
export class PlayerStateManager {
  state: PlayerState = 'ALIVE';
  private hitTime = 0;
  get canAct() { return this.state === 'ALIVE' || this.state === 'TAKING_DAMAGE'; }
  to(next: PlayerState) {
    if (!ALLOWED[this.state].includes(next)) return false;
    this.state = next; if (next === 'TAKING_DAMAGE') this.hitTime = .35;
    return true;
  }
  tick(dt: number) { if (this.state === 'TAKING_DAMAGE' && (this.hitTime -= dt) <= 0) this.state = 'ALIVE'; }
  reset() { this.state = 'ALIVE'; this.hitTime = 0; } // nouvelle partie uniquement
}
