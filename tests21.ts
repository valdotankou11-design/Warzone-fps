// Propulsion : impulsions, contrôle, limites, atterrissages, collisions.
import assert from 'node:assert';
import { THRUST, Jet, Box, newJet, groundOf, boost, blocked, fly, recharge, hop, impactDamage, land } from './thrust.ts';

const box = (x: number, z: number, w: number, h: number, d: number, y = 0): Box => ({ min: { x: x - w / 2, y, z: z - d / 2 }, max: { x: x + w / 2, y: y + h, z: z + d / 2 } });
const flat = groundOf([]), dt = 1 / 60;
function run(j: Jet, p: { x: number; z: number }, wish: [number, number] = [0, 0], g = flat, press: number[] = [], seconds = 12) {
  let t = 0, top = j.y, used = 0, impact = 0, fastest = 0;
  while (t < seconds) {
    if (press.length && t >= press[0]) { press.shift(); if (boost(j, ...wish)) used++; }
    recharge(j, dt);
    const s = j.air ? fly(j, p, wish[0], wish[1], dt, g) : {};
    top = Math.max(top, j.y); fastest = Math.max(fastest, Math.hypot(j.vx, j.vz)); if (s.landed !== undefined) impact = s.landed;
    t += dt; if (!j.air && !press.length) break;
  }
  return { t, top, used, impact, fastest };
}
const start = () => ({ j: newJet(), p: { x: 0, z: 0 } });

// 1. verticale : monte sans dériver et retombe
{ const { j, p } = start(); const r = run(j, p, [0, 0], flat, [0]); assert.ok(r.top > 1.8 && r.top < 2.3, `verticale ${r.top}`); assert.equal(p.x, 0); assert.equal(p.z, 0); assert.ok(!j.air && j.y === 0); assert.equal(impactDamage(r.impact), 0); }
// 2 à 4. avant, diagonale, latérale
for (const wish of [[0, -1], [.707, -.707], [1, 0]] as [number, number][]) {
  const { j, p } = start(); const r = run(j, p, wish, flat, [0]); const d = Math.hypot(p.x, p.z);
  assert.ok(d > 6.5 && d < 11, `distance ${d}`); assert.ok((p.x * wish[0] + p.z * wish[1]) / d > .99); assert.ok(r.top > 1.4);
}
// correction de trajectoire progressive, sans demi-tour instantané
{ const { j, p } = start(); boost(j, 0, -1); for (let i = 0; i < 12; i++) fly(j, p, 0, -1, dt, flat); const before = j.vz; fly(j, p, 0, 1, dt, flat); assert.ok(j.vz < 0 && j.vz > before && j.vz - before < 1, 'inertie'); j.vy = 9; for (let i = 0; i < 48; i++) fly(j, p, 0, 1, dt, flat); assert.ok(j.vz > 0, 'demi-tour obtenu en moins d’une seconde'); }
// 5 et 6. impulsions successives : plus haut, plus loin
const one = (() => { const { j, p } = start(); const r = run(j, p, [0, -1], flat, [0]); return { top: r.top, d: -p.z }; })();
const two = (() => { const { j, p } = start(); const r = run(j, p, [0, -1], flat, [0, .45]); assert.equal(r.used, 2); return { top: r.top, d: -p.z }; })();
assert.ok(two.top > one.top + .8 && two.d > one.d + 4, JSON.stringify({ one, two }));
// 7 et 8. épuisement puis retombée naturelle : jamais de vol sans fin
{ const { j, p } = start(); const press = Array.from({ length: 40 }, (_, i) => i * .4); const r = run(j, p, [0, 0], flat, press.slice(0, 6), 2.1); assert.equal(r.used, THRUST.maxBoosts); assert.ok(r.top <= THRUST.ceiling, `plafond ${r.top}`); assert.ok(r.top > 5, `hauteur ${r.top}`); }
{ const { j, p } = start(); boost(j, 0, 0); for (const _ of [1, 2, 3]) { j.cool = 0; boost(j, 0, 0); } j.cool = 0; assert.equal(blocked(j), 'count'); j.boosts = 0; assert.equal(blocked(j), 'fuel'); let t = 0; while (j.air && t < 10) { recharge(j, dt); fly(j, p, 0, 0, dt, flat); t += dt; } assert.ok(!j.air && t < 5, `retombée ${t}`); assert.ok(j.fuel < THRUST.cost, 'pas de recharge en vol'); for (let i = 0; i < 180; i++) recharge(j, dt); assert.equal(j.fuel, THRUST.tank); }
// temps de vol maximal
{ const j = newJet(); j.air = true; j.airT = THRUST.maxAir + .1; assert.equal(blocked(j), 'time'); }
// 9 à 11. sol plat, marches, toit
{ const roof = groundOf([box(0, -8, 8, 3.7, 8)]); const { j, p } = start(); run(j, p, [0, -1], roof, [0, .4, .8]); assert.ok(!j.air && Math.abs(j.y - 3.7) < 1e-6 && p.z < -4, `toit : y=${j.y} z=${p.z}`); }
{ const stairs = groundOf([box(0, -6, 4, .3, 1), box(0, -7, 4, .6, 1), box(0, -8, 4, .9, 1)]); const j = newJet(), p = { x: 0, z: -8 }; j.y = 5; j.air = true; run(j, p, [0, 0], stairs); assert.equal(j.y, .9); }
// 12. contre un mur : on s'arrête sans le traverser
{ const wall = groundOf([box(0, -4, 20, 12, .5)]); const { j, p } = start(); run(j, p, [0, -1], wall, [0, .4, .8, 1.2]); assert.ok(p.z >= -4 + .25 + .39, `mur : ${p.z}`); assert.ok(!j.air); }
// plafond bas et espace étroit
{ const low = groundOf([box(0, 0, 4, .3, 4, 2.4)]); const { j, p } = start(); const r = run(j, p, [0, 0], low, [0]); assert.ok(r.top <= 2.4 - THRUST.head + 1e-6 && r.top >= 0, `plafond ${r.top}`); }
{ const gap = groundOf([box(-1, 0, .5, 8, 20), box(1, 0, .5, 8, 20)]); const { j, p } = start(); run(j, p, [1, -.2], gap, [0, .4]); assert.ok(Math.abs(p.x) < .75 - .39 + .001 && !j.air); }
// chute à grande vitesse : la dalle mince n'est pas traversée, même avec une image longue
{ const slab = groundOf([box(0, 0, 10, .1, 10, 3)]); const j = newJet(), p = { x: 0, z: 0 }; j.y = 11; j.air = true; j.vy = -30; for (let i = 0; i < 10 && j.air; i++) fly(j, p, 0, 0, .1, slab); assert.equal(j.y, 3.1); }
// bord du terrain
{ const j = newJet(), p = { x: 38.5, z: 0 }; boost(j, 1, 0); run(j, p, [1, 0]); assert.ok(p.x <= THRUST.limit); }
// frôler un obstacle n'est pas atterrir
{ const post = groundOf([box(1.2, -3, 1, 2, 1)]); const j = newJet(), p = { x: 0, z: 0 }; j.y = 4; j.air = true; j.vz = -8; fly(j, p, 0, -1, .5, post); assert.ok(j.air); }
// saut ordinaire et atterrissage brutal
{ const { j, p } = start(); assert.ok(hop(j) && !hop(j)); const r = run(j, p); assert.ok(r.top > 1.2 && r.top < 1.5); }
assert.equal(impactDamage(15), 0); assert.ok(impactDamage(21) >= 20 && impactDamage(21) <= 30);
{ const j = newJet(); boost(j, 0, 0); land(j, 0); assert.equal(j.boosts, 0); assert.equal(j.vy, 0); }
console.log('OK propulsion');
