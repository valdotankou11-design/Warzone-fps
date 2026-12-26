// Tests des règles de survie, sans navigateur : npx tsx tests.ts
import assert from 'node:assert/strict';
import { Health } from './health';
import { Armor } from './armor';
import { applyDamage, Damageable } from './damage';
import { PlayerStateManager } from './playerstate';
import { RespawnManager, chooseSpawn } from './respawn';
import { DeathSystem } from './death';
import { HealingSystem } from './healing';
import { Brain } from './brain';
let n = 0; const test = (name: string, fn: () => void) => { fn(); n++; console.log('✓ ' + name); };
const src = { name: 'test' }, point = { x: 0, y: 0, z: 0 };
const make = (armor = 0): Damageable => ({ name: 't', health: new Health(100), armor: new Armor(100, armor) });
const shoot = (target: Damageable, amount: number, multiplier?: number) => applyDamage({ source: src, target, amount, type: 'bullet', point, multiplier });

test('la santé diminue et ne descend jamais sous zéro', () => { const t = make(); shoot(t, 30); assert.equal(t.health.hp, 70); shoot(t, 999); assert.equal(t.health.hp, 0); });
test('l\'armure absorbe une partie puis s\'épuise', () => {
  const t = make(10); shoot(t, 8); assert.equal(t.health.hp, 96); assert.equal(t.armor!.value, 6);
  shoot(t, 50); assert.equal(t.armor!.value, 0); assert.equal(t.health.hp, 52);
});
test('le feu ignore l\'armure', () => { const t = make(50); applyDamage({ source: src, target: t, amount: 6, type: 'environment', point }); assert.deepEqual([t.health.hp, t.armor!.value], [94, 50]); });
test('multiplicateur appliqué', () => { const t = make(); shoot(t, 28, 2); assert.equal(t.health.hp, 44); });
test('valeurs invalides ignorées', () => { const t = make(); for (const v of [0, -5, NaN]) assert.equal(shoot(t, v), null); assert.equal(t.health.hp, 100); });
test('une seule mort pour des tirs simultanés', () => { const t = make(); const r = [shoot(t, 60), shoot(t, 60), shoot(t, 60)]; assert.equal(r.filter(x => x?.killed).length, 1); assert.equal(r[2], null); });
test('cible invulnérable', () => { const t = { ...make(), vulnerable: () => false }; assert.equal(shoot(t, 50), null); });
test('santé maximale configurable', () => { const h = new Health(150); assert.equal(h.hp, 150); h.damage(10); h.heal(999); assert.equal(h.hp, 150); });
test('mort, compte à rebours, respawn unique et protection', () => {
  let spawns = 0; const s = new PlayerStateManager();
  const r = new RespawnManager(s, { respawnDelay: 5, transition: .5, protection: 2 }, () => spawns++), d = new DeathSystem(s, r, 5);
  assert.equal(r.request(), false);
  assert.equal(d.die('a'), true); assert.equal(d.die('b'), false); assert.equal(d.deaths, 1); assert.equal(s.canAct, false);
  r.tick(4.9); assert.equal(r.request(), false);
  r.tick(.2); assert.equal(r.request(), true); assert.equal(r.request(), false); assert.equal(s.state, 'RESPAWNING'); assert.equal(s.canAct, false);
  r.tick(.3); assert.equal(spawns, 0); r.tick(.3); r.tick(1); assert.equal(spawns, 1); assert.equal(s.state, 'ALIVE'); assert.ok(r.protection > 0);
});
test('TAKING_DAMAGE revient à ALIVE', () => { const s = new PlayerStateManager(); s.to('TAKING_DAMAGE'); assert.equal(s.canAct, true); s.tick(1); assert.equal(s.state, 'ALIVE'); assert.equal(s.to('RESPAWNING'), false); });
test('trousse limitée, plafonnée, réapprovisionnée', () => {
  const hs = new HealingSystem(), k = hs.add(0, 0, { amount: 40, charges: 1, restock: 30 }), h = new Health(100);
  assert.equal(hs.use(k, h), 0); assert.equal(k.charges, 1);
  h.damage(10); assert.equal(hs.use(k, h), 10); assert.equal(h.hp, 100); h.damage(50); assert.equal(hs.use(k, h), 0); assert.equal(hs.near(0, 0), undefined);
  hs.tick(31); assert.equal(hs.use(k, h), 40);
  h.damage(999); hs.tick(31); assert.equal(hs.use(k, h), 0, 'un mort ne se soigne pas');
});
test('choix du spawn : loin des ennemis, jamais dans un obstacle', () => {
  const pts = [{ x: 0, z: 0 }, { x: 30, z: 30 }, { x: -30, z: -30 }];
  assert.equal(chooseSpawn(pts, [{ x: 2, z: 2 }, { x: 28, z: 28 }], () => true, () => false), pts[2]);
  assert.equal(chooseSpawn(pts, [], p => p.x === 30, () => false), pts[1]);
});
test('un soldat mort ne tire plus', () => {
  const b = new Brain(0); b.spawn({ x: 0, z: 0 });
  const t: Damageable = { name: 's', health: b.health, onDamage: () => b.react({ x: 0, z: 5 }) };
  shoot(t, 500); assert.equal(b.state, 'mort');
  const w = { free: () => true, los: () => true, covers: [] };
  for (let i = 0; i < 300; i++) assert.equal(b.update(.05, { x: 0, z: 5, alive: true }, w, [b], 2), null);
  b.spawn({ x: 1, z: 1 }); assert.equal(b.health.hp, 100);
});
console.log(`\n${n} tests réussis`);
