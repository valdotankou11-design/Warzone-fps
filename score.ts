// ScoreManager : score individuel et d'équipe, sans récompenser deux fois la même action unique
import type { EventManager, Team } from './events';
import { SCORE } from './config';
export class ScoreManager {
  total = 0; mission = 0; kills = 0; objectives = 0;
  team: Record<Team, number> = { alpha: 0, enemy: 0 };
  private once = new Set<string>();
  constructor(events: EventManager) {
    events.on('enemy-killed', e => {
      this.kills++;
      this.add((e.commander ? SCORE.commander : SCORE.kill + (e.kind === 'Précision' ? SCORE.dangerous : 0)) + (e.head ? SCORE.headshot : 0), e.team);
    });
    events.on('objective-completed', e => { if (this.add(e.type === 'capture' ? SCORE.capture : e.type === 'defend' ? SCORE.defense : SCORE.objective, e.team, e.key)) this.objectives++; });
    events.on('secondary-completed', e => { if (this.add(SCORE.secondary, 'alpha', e.key)) this.objectives++; });
  }
  add(points: number, team: Team = 'alpha', key?: string) {
    if (key) { if (this.once.has(key)) return 0; this.once.add(key); }
    this.total += points; this.mission += points; this.team[team] += points; return points;
  }
  newMission() { this.total = this.mission = this.kills = this.objectives = 0; this.team = { alpha: 0, enemy: 0 }; this.once.clear(); }
}
