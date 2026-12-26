// EventManager : bus central. Les données sont sérialisables (synchronisation multijoueur future).
export type Team = 'alpha' | 'enemy';
export type Events = {
  'mission-started': { id: string; name: string };
  'mission-completed': { id: string };
  'mission-failed': { id: string; reason: string };
  'objective-started': { title: string; first: boolean };
  'objective-completed': { title: string; key: string; type: string; team: Team };
  'secondary-completed': { title: string; key: string };
  'zone-capturing': { x: number; z: number; team: Team };
  'zone-contested': { x: number; z: number };
  'zone-captured': { x: number; z: number; team: Team };
  'enemy-detected': { x: number; z: number };
  'enemy-killed': { kind: string; weapon: string; head: boolean; commander: boolean; team: Team };
  'wave-started': { index: number; total: number };
  'wave-cleared': { index: number; total: number };
  'installation-attacked': { id: string; hostile: boolean };
  'installation-destroyed': { id: string; hostile: boolean };
};
export class EventManager {
  private subs = new Map<keyof Events, ((data: any) => void)[]>();
  on<K extends keyof Events>(type: K, fn: (data: Events[K]) => void) { const l = this.subs.get(type); if (l) l.push(fn); else this.subs.set(type, [fn]); }
  emit<K extends keyof Events>(type: K, data: Events[K]) { this.subs.get(type)?.forEach(fn => fn(data)); }
}
