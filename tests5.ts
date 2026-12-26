// Tests des règles de la mission 5 : npx tsx tests5.ts
import assert from 'node:assert/strict';
import { EventManager } from './events';
import { CaptureZone } from './capture';
import { MissionSystem } from './missionsystem';
import { MissionManager } from './missions';
import { MISSIONS } from './missiondata';
import { ScoreManager } from './score';
import { RewardManager } from './rewards';
import { SupplyManager } from './supplies';
import { Health } from './health';
import { applyDamage, Damageable } from './damage';
import type { Field, Unit } from './objectives';
let n = 0; const test = (name: string, fn: () => void) => { fn(); n++; console.log('✓ ' + name); };

function world() {
  const units: (Unit & { dead: boolean })[] = [], me = { x: 0, z: 34, alive: true };
  const inst: Record<string, Damageable> = { post: { name: 'post', health: new Health(100) }, antenna: { name: 'antenna', health: new Health(500) } };
  const field: Field = { player: () => me, soldiers: () => units.filter(u => !u.dead), spawn: u => { units.push({ ...u, dead: false }); return true; }, installation: id => inst[id] };
  return { units, me, inst, field, killAll: () => units.forEach(u => u.dead = true) };
}
const run = (m: MissionSystem, seconds: number) => { for (let t = 0; t < seconds; t += .1) m.update(.1); };
const go = (w: ReturnType<typeof world>, m: MissionSystem) => Object.assign(w.me, m.objective.step.at);

test('capture progressive, contestée, reprise', () => {
  const ev = new EventManager(); let contested = 0; ev.on('zone-contested', () => contested++);
  const z = new CaptureZone(0, 0, 5, 10, ev);
  z.update(5, { alpha: 1, enemy: 0 }); assert.equal(z.progress, .5);
  z.update(3, { alpha: 1, enemy: 2 }); z.update(1, { alpha: 1, enemy: 1 }); assert.equal(z.progress, .5); assert.equal(contested, 1);
  z.update(2, { alpha: 0, enemy: 1 }); assert.ok(Math.abs(z.progress - .3) < 1e-9);
  z.update(8, { alpha: 1, enemy: 0 }); assert.ok(z.done); assert.equal(z.owner, 'alpha');
});
test('mission 1 : rejoindre, éliminer, capturer', () => {
  const ev = new EventManager(), w = world(), score = new ScoreManager(ev), m = new MissionSystem(MISSIONS[0], w.field, ev);
  run(m, 1); assert.equal(m.index, 0); go(w, m); run(m, .1); assert.equal(m.index, 1);
  run(m, 2); assert.equal(m.index, 1); w.killAll(); run(m, .1); assert.equal(m.index, 2);
  w.units.forEach(u => { if (u.order?.type === 'attack') Object.assign(u, m.objective.step.at); });
  go(w, m); run(m, 20); assert.equal(m.status, 'ACTIVE'); assert.equal(m.objective.zone!.contested, true);
  w.killAll(); m.commanderKilled(); run(m, 13); assert.equal(m.status, 'COMPLETED');
  assert.deepEqual(m.secondaries.map(s => s.id).sort(), ['commander', 'nodeath']);
  assert.equal(score.objectives, 5); assert.equal(score.total, 150 + 150 + 400 + 250 + 250);
});
test('mission 2 : trois vagues repoussées', () => {
  const ev = new EventManager(), w = world(), m = new MissionSystem(MISSIONS[1], w.field, ev);
  const waves: number[] = []; ev.on('wave-started', e => waves.push(e.index));
  go(w, m); run(m, .2);
  for (let i = 0; i < 1500 && m.status === 'ACTIVE'; i++) { m.update(.1); if (i % 60 === 59) w.killAll(); }
  assert.deepEqual(waves, [1, 2, 3]); assert.equal(m.status, 'COMPLETED'); assert.equal(w.units.length, 4 + 6 + 7);
  for (const u of w.units) assert.ok(Math.hypot(u.x - m.mission.steps[0].at.x, u.z - 8) >= 18, 'apparition trop proche');
});
test('mission 2 : position détruite = échec', () => {
  const ev = new EventManager(), w = world(), m = new MissionSystem(MISSIONS[1], w.field, ev);
  go(w, m); run(m, .2); w.me.alive = false;
  for (let i = 0; i < 1500 && m.status === 'ACTIVE'; i++) { m.update(.1); w.units.forEach(u => Object.assign(u, m.objective.step.at)); }
  assert.equal(m.status, 'FAILED'); assert.ok(w.inst.post.health.dead);
});
const sabotage = () => {
  const ev = new EventManager(), w = world(), m = new MissionSystem(MISSIONS[2], w.field, ev);
  go(w, m); run(m, .2); assert.equal(m.index, 1);
  const before = w.units.length; m.raiseAlarm(); m.raiseAlarm(); run(m, .2); assert.equal(w.units.length, before + 3);
  applyDamage({ source: { name: 'Vous' }, target: w.inst.antenna, amount: 999, type: 'grenade', point: { x: 0, y: 0, z: 0 } });
  run(m, .2); assert.equal(m.index, 2); return { w, m };
};
test('mission 3 : sabotage puis extraction', () => { const { w, m } = sabotage(); go(w, m); run(m, 3.5); assert.equal(m.status, 'COMPLETED'); });
test('mission 3 : extraction manquée = échec', () => { const { m } = sabotage(); run(m, 91); assert.equal(m.status, 'FAILED'); });
test('échec après trop de morts', () => { const m = new MissionSystem(MISSIONS[0], world().field, new EventManager()); m.playerDied(); m.playerDied(); assert.equal(m.status, 'ACTIVE'); m.playerDied(); assert.equal(m.status, 'FAILED'); });
test('statuts et déblocage', () => {
  const s = new MissionManager(MISSIONS);
  assert.equal(s.statusOf('defense'), 'LOCKED'); assert.equal(s.start('defense'), false);
  s.start('reconquete'); assert.equal(s.statusOf('reconquete'), 'ACTIVE'); s.finish('reconquete', false); assert.equal(s.statusOf('reconquete'), 'FAILED');
  s.start('reconquete'); s.finish('reconquete', true); assert.equal(s.statusOf('defense'), 'AVAILABLE'); assert.equal(s.statusOf('sabotage'), 'LOCKED');
});
test('pas de récompense répétée', () => {
  const ev = new EventManager(), sc = new ScoreManager(ev);
  for (let i = 0; i < 3; i++) ev.emit('objective-completed', { title: 't', key: 'a', type: 'capture', team: 'alpha' });
  assert.equal(sc.total, 400);
  const r = new RewardManager(), m = MISSIONS[0];
  assert.equal(r.grant(m.id, m.reward, 0).points, 500); assert.equal(r.grant(m.id, m.reward, 0).points, 125); assert.ok(r.has('grenade'));
});
test('ravitaillement limité', () => {
  const s = new SupplyManager(), box = s.add('ammo', 0, 0, 1, 40); let full = true;
  const o = { ammo: () => !full, armor: () => false, grenades: () => false };
  assert.equal(s.use(box, o), false); assert.equal(box.charges, 1); full = false;
  assert.equal(s.use(box, o), true); assert.equal(s.use(box, o), false); s.tick(41, 9, 9); assert.equal(box.charges, 1);
  for (let i = 0; i < 20; i++) s.drop(i, i); assert.equal(s.items.filter(i => i.kind === 'drop').length, 4);
});
console.log(`\n${n} tests réussis`);
import { Brain } from './brain';
{ // un assaillant alerté en boucle continue d'avancer vers son objectif
  const open = { free: () => true, los: () => false, covers: [] }, b = new Brain(0);
  b.spawn({ x: 20, z: 0 }); b.setOrder({ type: 'attack', x: 0, z: 0, r: 5 });
  for (let i = 0; i < 300; i++) { b.hear({ x: -10, z: 0 }); b.update(.05, { x: -10, z: 0, alive: true }, open, [b], 1); }
  assert.ok(Math.hypot(b.x, b.z) <= 6, `resté à ${b.x}`); console.log('✓ les renforts alertés rejoignent la zone');
}
