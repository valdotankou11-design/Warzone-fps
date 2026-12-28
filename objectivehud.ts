// ObjectiveHUD : panneau de mission, notifications, menu de sélection
import type { EventManager } from './events';
import type { MissionSystem } from './missionsystem';
import type { MissionManager } from './missions';
const $ = (id: string) => document.getElementById(id)!;
const cache = new Map<string, string>();
const set = (id: string, v: string) => { if (cache.get(id) !== v) { cache.set(id, v); $(id).textContent = v; } };
const STATUS = { LOCKED: 'Verrouillée', AVAILABLE: 'Disponible', ACTIVE: 'En cours', COMPLETED: 'Fait : Terminée', FAILED: 'Échouée' };

export class ObjectiveHUD {
  private queue: [string, string][] = []; private busy = 0;
  constructor(events: EventManager) {
    const n = (t: string, d = '') => { if (this.queue.length < 4) this.queue.push([t, d]); };
    events.on('objective-started', o => n(o.first ? 'OBJECTIF EN COURS' : 'OBJECTIF DÉBLOQUÉ', o.title));
    events.on('objective-completed', o => n('OBJECTIF ACCOMPLI', o.title));
    events.on('secondary-completed', o => n('BONUS ACCOMPLI', o.title));
    events.on('zone-contested', () => n('ZONE CONTESTÉE'));
    events.on('zone-captured', z => n('ZONE CAPTURÉE', z.team === 'alpha' ? 'La position est à vous' : ''));
    events.on('wave-started', w => n(`VAGUE ${w.index}/${w.total}`));
    events.on('wave-cleared', w => n('VAGUE REPOUSSÉE', `${w.index}/${w.total}`));
    events.on('installation-attacked', i => { if (!i.hostile) n('POSITION ATTAQUÉE'); });
  }
  clear() { this.queue = []; this.busy = 0; $('notice').className = ''; }
  // custom : panneau fourni par la campagne
  update(dt: number, m: MissionSystem | null, fallback: string, custom?: { name: string; goal: string; prog: string; sec: string; ratio: number }) {
    if ((this.busy -= dt) <= 0) {
      const next = this.queue.shift();
      $('notice').className = next ? 'show' : '';
      if (next) { $('ntitle').textContent = next[0]; $('ntext').textContent = next[1]; this.busy = 2; }
    }
    if (custom) { set('mname', custom.name); set('mgoal', custom.goal); set('mprog', custom.prog); set('msec', custom.sec); $('mbar').style.width = `${Math.round(custom.ratio * 100)}%`; return; }
    if (!m) { set('mname', 'MATCH À MORT'); set('mgoal', fallback); set('mprog', ''); set('msec', ''); $('mbar').style.width = '0'; return; }
    const o = m.objective, v = o.view();
    set('mname', `${m.mission.name} · ${Math.min(m.index + 1, m.mission.steps.length)}/${m.mission.steps.length}`);
    set('mgoal', o.step.title); set('mprog', v.text);
    set('msec', m.mission.secondary.map(s => `${({ ok: 'Fait :', raté: 'Raté :', 'en cours': '○' })[m.state(s)]} ${s.title}`).join('\n'));
    $('mbar').style.width = `${Math.round(v.ratio * 100)}%`;
  }
  menu(missions: MissionManager, selected: string, pick: (id: string) => void, campaign: { id: string; name: string; description: string; done: boolean }) {
    const list = [{ id: campaign.id, name: campaign.name, description: campaign.description, status: campaign.done ? 'COMPLETED' as const : 'AVAILABLE' as const }, { id: 'dm', name: 'MATCH À MORT', description: '15 éliminations', status: 'AVAILABLE' as const }, ...missions.missions.map(m => ({ ...m, status: missions.statusOf(m.id) }))];
    $('missions').replaceChildren(...list.map(m => {
      const b = document.createElement('button'); b.dataset.id = m.id; b.disabled = m.status === 'LOCKED'; b.className = m.id === selected ? 'sel' : '';
      const [name, desc, status] = ['b', 'span', 'small'].map(t => document.createElement(t));
      name.textContent = m.name; desc.textContent = m.description; status.textContent = m.id === 'dm' ? 'Libre' : STATUS[m.status];
      b.append(name, desc, status); b.onclick = () => pick(m.id); return b;
    }));
  }
}
