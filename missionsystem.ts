// MissionSystem : déroule les étapes de la mission active, sans rien demander au joueur
import type { EventManager } from './events';
import { ObjectiveManager, Field } from './objectives';
import type { Mission, Secondary } from './missiondata';
export class MissionSystem {
  index = 0; objective: ObjectiveManager; status: 'ACTIVE' | 'COMPLETED' | 'FAILED' = 'ACTIVE';
  time = 0; reason = ''; secondaries: Secondary[] = []; // secondaires validés
  private deaths = 0; private commanderDown = false; private worst = 1; private alarmed = false;
  private alarm: import('./objectives').Unit[] = [];
  constructor(public mission: Mission, private field: Field, private events: EventManager) {
    events.emit('mission-started', { id: mission.id, name: mission.name });
    this.objective = this.open(0);
  }
  private open(i: number) {
    const step = this.mission.steps[i];
    this.events.emit('objective-started', { title: step.title, first: i === 0 });
    return new ObjectiveManager(step, this.field, this.events);
  }
  // notifications venant du jeu
  playerDied() { this.deaths++; if (this.deaths >= this.mission.maxDeaths) this.fail('Plus de vies'); }
  commanderKilled() { this.commanderDown = true; this.secondary('commander'); }
  raiseAlarm() { const s = this.objective.step; if (s.type === 'destroy' && !this.alarmed) { this.alarmed = true; this.alarm = [...s.alarm ?? []]; } }
  private secondary(id: Secondary['id']) {
    const s = this.mission.secondary.find(x => x.id === id);
    if (!s || this.secondaries.includes(s)) return;
    this.secondaries.push(s); this.events.emit('secondary-completed', { title: s.title, key: `${this.mission.id}:${s.id}` });
  }
  // état d'un objectif secondaire pour l'affichage
  state(s: Secondary) { if (this.secondaries.includes(s)) return 'ok'; return (s.id === 'nodeath' && this.deaths) || (s.id === 'integrity' && this.worst < s.value!) || (s.id === 'fast' && this.time > s.value!) ? 'raté' : 'en cours'; }
  private fail(reason: string) {
    if (this.status !== 'ACTIVE') return;
    this.status = 'FAILED'; this.reason = reason; this.events.emit('mission-failed', { id: this.mission.id, reason });
  }
  update(dt: number) {
    if (this.status !== 'ACTIVE') return;
    this.time += dt; this.alarm = this.alarm.filter(u => !this.field.spawn(u));
    const o = this.objective, r = o.update(dt);
    if (o.defense) this.worst = Math.min(this.worst, o.defense.integrity);
    if (r === 'failed') return this.fail(o.reason);
    if (r !== 'done') return;
    this.events.emit('objective-completed', { title: o.step.title, key: `${this.mission.id}:${this.index}`, type: o.step.type, team: 'alpha' });
    if (++this.index < this.mission.steps.length) { this.objective = this.open(this.index); return; }
    for (const s of this.mission.secondary) if ((s.id === 'nodeath' && !this.deaths) || (s.id === 'integrity' && this.worst >= s.value!) || (s.id === 'fast' && this.time <= s.value!) || (s.id === 'commander' && this.commanderDown)) this.secondary(s.id);
    this.status = 'COMPLETED'; this.events.emit('mission-completed', { id: this.mission.id });
  }
}
