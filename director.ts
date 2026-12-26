// Réactions des soldats aux événements de mission (l'IA reste dans brain.ts)
import type { EventManager } from './events';
import type { Battlefield } from './battlefield';
import type { MissionSystem } from './missionsystem';
export function bindDirector(events: EventManager, field: Battlefield, mission: () => MissionSystem | null) {
  const near = (x: number, z: number, r: number) => field.active.filter(e => !e.dead && Math.hypot(e.x - x, e.z - z) < r);
  // capture en cours : les soldats proches viennent contester
  events.on('zone-capturing', z => near(z.x, z.z, 30).forEach(e => e.order({ type: 'attack', x: z.x, z: z.z, r: 5 })));
  // installation ennemie touchée : alarme, renforts, et les gardes cherchent le tireur
  events.on('installation-attacked', i => {
    if (!i.hostile) return;
    mission()?.raiseAlarm();
    const t = field.installation(i.id); near(t.x, t.z, 35).forEach(e => e.alertTo({ x: t.x, z: t.z }));
  });
}
