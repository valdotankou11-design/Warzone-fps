// Campagnes : déverrouillage dans l'ordre. npx -y tsx tests12.ts
import assert from 'node:assert/strict';
import { CAMPAIGNS, missionState, progress } from './campaigns.ts';
const c = CAMPAIGNS[0], ids = c.missions.map(m => m.id);
assert.equal(c.missions.length, 9);
assert.equal(new Set(ids).size, 9);
assert.equal(missionState(c, 0, []), 'playable');
for (let i = 1; i < 9; i++) assert.equal(missionState(c, i, []), 'locked');
assert.equal(missionState(c, 0, [ids[0]]), 'done');
assert.equal(missionState(c, 1, [ids[0]]), 'soon', 'mission 2 ouverte mais pas encore construite');
assert.equal(missionState(c, 2, [ids[0]]), 'locked');
// avec des missions construites, chacune ouvre la suivante
const full = { ...c, missions: c.missions.map(m => ({ ...m, playable: true })) };
for (let n = 0; n < 9; n++) for (let i = 0; i < 9; i++)
  assert.equal(missionState(full, i, ids.slice(0, n)), i < n ? 'done' : i === n ? 'playable' : 'locked');
assert.deepEqual(progress(c, [ids[0]]).label, 'En cours');
console.log('Campagnes : OK');
