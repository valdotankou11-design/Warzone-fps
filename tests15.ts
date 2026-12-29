// Armes : emplacements, ramassage et remplacement, maîtrise, armes du terrain. npx -y tsx tests15.ts
import assert from 'node:assert/strict';
import { Arsenal } from './arsenal.ts';
import { weapons, BASE_WEAPONS, CARRY_SLOTS } from './config.ts';
import { Mastery, MASTERY_XP, MATCH_CAP, damageBonus, masteryLevel } from './mastery.ts';
import { WeaponStock, WEAPON_SPOTS, RESTOCK, DROPPED_LIFE } from './weaponstock.ts';

const g = new Arsenal(); g.reset();
assert.deepEqual(g.carried, [0, 1, 2, 3]); assert.equal(g.full, true);
// plein : remplacement obligatoire ; annuler (ne rien faire) ne change rien
assert.equal(g.take({ id: 4, ammo: 30, res: 120 }).ok, false); assert.deepEqual(g.carried, [0, 1, 2, 3]);
g.ammo[1] = 3; g.res[1] = 7;
const swap = g.take({ id: 6, ammo: 10, res: 30 }, 1);
assert.deepEqual(swap.dropped, { id: 1, ammo: 3, res: 7 }); assert.deepEqual(g.carried, [0, 6, 2, 3]); assert.equal(g.i, 6);
// l'arme reprise retrouve ses munitions
g.take({ ...swap.dropped! }, 6); assert.deepEqual([g.ammo[1], g.res[1]], [3, 7]);
// déjà portée : munitions seulement, jamais au-delà du maximum
g.res[0] = 0; assert.equal(g.take({ id: 0, ammo: 30, res: 500 }).ok, true); assert.equal(g.res[0], g.maxRes(0)); assert.equal(g.take({ id: 0, ammo: 30, res: 500 }).ok, false);
// sac : un emplacement de plus
g.extra = 1; g.reset(); assert.equal(g.slots, CARRY_SLOTS + 1); assert.equal(g.take({ id: 8, ammo: 100, res: 200 }).ok, true); assert.equal(g.carried.length, 5);
g.select(4); assert.equal(g.i, 8); g.cycle(); assert.equal(g.i, 0);
g.reset(); assert.equal(g.carried.length, BASE_WEAPONS); // perdues à la mort

// maîtrise : lente, plafonnée par partie, bonus limité
assert.equal(damageBonus(0), 0); assert.equal(damageBonus(99), .05); assert.equal(masteryLevel(1e9), 10);
const mem = new Map<string, string>(), store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
const m = new Mastery(store);
for (let i = 0; i < 500; i++) { m.damage('AK-47', 100, true, true); m.shot('AK-47', true); }
assert.equal(m.commit()[0].xp, MATCH_CAP); assert.equal(m.level('AK-47'), 1); assert.equal(m.level('M4A1'), 0);
for (let i = 0; i < 40; i++) m.shot('MP5', false); assert.equal(m.commit().length, 0); // tirer dans le vide ne rapporte rien
m.damage('Grenade', 100, true, false); assert.equal(m.commit().length, 0);
m.damage('MP5', 100, true, false); m.discard(); assert.equal(m.commit().length, 0);
assert.ok(MASTERY_XP[10] / MATCH_CAP >= 100);
assert.equal(new Mastery(store).xp('AK-47'), MATCH_CAP);
mem.set('wz-mastery', '{'); assert.equal(new Mastery(store).xp('AK-47'), 0);

// armes du terrain
const s = new WeaponStock(); s.load(0);
assert.equal(s.items.length, WEAPON_SPOTS[0].length);
for (const spots of WEAPON_SPOTS) for (const p of spots) assert.ok(p.id >= BASE_WEAPONS && p.id < weapons.length);
const it = s.items[0]; assert.equal(s.near(it.x, it.y, it.z), it); assert.equal(s.near(it.x, it.y + 3, it.z), undefined);
s.take(it); assert.equal(s.near(it.x, it.y, it.z), undefined); s.tick(RESTOCK + 1); assert.equal(it.active, true);
s.drop({ id: 1, ammo: 3, res: 7 }, 0, 0, 0); assert.equal(s.near(0, 0, 0)!.id, 1); s.tick(DROPPED_LIFE + 1); assert.equal(s.near(0, 0, 0), undefined);
s.load(null); assert.equal(s.items.length, 0);
console.log('Armes : OK');
