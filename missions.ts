// MissionManager : catalogue et statuts (LOCKED, AVAILABLE, ACTIVE, COMPLETED, FAILED)
import type { Mission } from './missiondata';
export type MissionStatus = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED' | 'FAILED';
export class MissionManager {
  private status = new Map<string, MissionStatus>();
  constructor(public missions: Mission[], completed: string[] = [], private unlockAll = false) {
    for (const m of missions) this.status.set(m.id, completed.includes(m.id) ? 'COMPLETED' : 'LOCKED');
    this.unlock();
  }
  get(id: string) { return this.missions.find(m => m.id === id); }
  statusOf(id: string) { return this.status.get(id) ?? 'LOCKED'; }
  get completed() { return this.missions.filter(m => this.done.has(m.id)).map(m => m.id); }
  private done = new Set<string>();
  private unlock() {
    for (const m of this.missions) {
      if (this.status.get(m.id) === 'COMPLETED') this.done.add(m.id);
      if (this.status.get(m.id) === 'LOCKED' && (this.unlockAll || !m.requires || this.done.has(m.requires))) this.status.set(m.id, 'AVAILABLE');
    }
  }
  start(id: string) {
    if (this.statusOf(id) === 'LOCKED') return false;
    for (const [k, s] of this.status) if (s === 'ACTIVE') this.status.set(k, this.done.has(k) ? 'COMPLETED' : 'AVAILABLE'); // abandon
    this.status.set(id, 'ACTIVE'); return true;
  }
  finish(id: string, won: boolean) {
    if (this.statusOf(id) !== 'ACTIVE') return false;
    if (won) this.done.add(id);
    this.status.set(id, won ? 'COMPLETED' : 'FAILED'); this.unlock(); return true;
  }
}
