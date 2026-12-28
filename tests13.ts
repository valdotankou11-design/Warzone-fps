// IA tactique et adaptation, sans rendu. npx -y tsx tests13.ts
import assert from 'node:assert/strict';
import { Brain, findPath, World, Vec } from './brain';
import { memory } from './tactics';

// monde d'essai : rectangles pleins ; la vue est coupée s'ils sont sur la ligne
type R = [number, number, number, number];
function world(walls: R[] = [], covers: Vec[] = []): World {
  const inside = (x: number, z: number) => walls.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
  return { covers, free: (x, z) => Math.abs(x) < 39 && Math.abs(z) < 39 && !inside(x, z),
    los: (a, b) => { for (let i = 1; i < 60; i++) if (inside(a.x + (b.x - a.x) * i / 60, a.z + (b.z - a.z) * i / 60)) return false; return true; } };
}
const run = (s: number, squad: Brain[], w: World, p: Vec & { alive: boolean }, level = 2, each?: () => void) => {
  for (let t = 0; t < s; t += .05) { memory.tick(.05); for (const b of squad) b.update(.05, p, w, squad, level); each?.(); }
};
const soldier = (x: number, z: number, kind = 0) => { const b = new Brain(kind); b.spawn({ x, z }); b.heading = Math.atan2(-x, -z); return b; };
const ok = (t: string) => console.log('OK', t);
let w = world();

// 1. itinéraire : après des pertes dans un passage, les soldats passent ailleurs
memory.reset();
const direct = findPath(w, { x: -20, z: 0 }, { x: 20, z: 0 });
assert.ok(direct.every(p => Math.abs(p.z) <= 1));
for (let i = 0; i < 3; i++) memory.death({ x: 0, z: 0 }, { x: 0, z: 30 }, false);
const detour = findPath(w, { x: -20, z: 0 }, { x: 20, z: 0 }, p => memory.dangerAt(p));
assert.ok(Math.max(...detour.map(p => Math.abs(p.z))) >= 4); assert.deepEqual(detour.at(-1), { x: 20, z: 0 }); ok('contourne le passage meurtrier');

// 2. abri : la position depuis laquelle le joueur tue est évitée
memory.reset();
const wallA: R = [-1, 4, 1, 5], wallB: R = [7.5, 4, 10, 5], covers = [{ x: 0, z: 7 }, { x: 10, z: 7 }];
w = world([wallA, wallB], covers);
let b = soldier(2, 6); b.health.hp = 20; b.react({ x: 0, z: -10 }); run(.3, [b], w, { x: 0, z: -10, alive: true });
assert.ok(b.goal && Math.abs(b.goal.x) < .1, 'abri le plus proche');
for (let i = 0; i < 3; i++) memory.death({ x: 30, z: 30 }, { x: -12, z: 14 }, false); // tireur qui voit le premier abri
b = soldier(2, 6); b.health.hp = 20; b.react({ x: 0, z: -10 });
w = world([wallA, wallB, [4, 6, 5, 8]], covers); memory.reset(); for (let i = 0; i < 3; i++) memory.death({ x: -30, z: -30 }, { x: -8, z: 7 }, false);
b = soldier(2, 6); b.health.hp = 20; b.react({ x: 0, z: -10 }); run(.3, [b], w, { x: 0, z: -10, alive: true });
assert.ok(b.goal && Math.abs(b.goal.x - 10) < .1, `abri exposé évité (${b.goal?.x})`); ok("évite l’abri exposé à la position du joueur");

// 3. grenade : on s'écarte, et les soldats s'espacent davantage ensuite
memory.reset(); w = world();
b = soldier(0, 0); assert.equal(b.dodge({ x: 1, z: 0 }, w), true);
run(1.2, [b], w, { x: 30, z: 30, alive: false }); assert.ok(Math.hypot(b.x - 1, b.z) > 4, 'éloigné de la grenade'); ok('fuit la grenade');
assert.ok(memory.spacing < 1.3); memory.grenade(); memory.grenade(); assert.ok(memory.spacing > 2.9); ok('s’espace après des grenades');

// 4. joueur retranché : au moins un soldat contourne pendant qu'un autre le fixe
memory.reset(); w = world();
const me = { x: 0, z: -10, alive: true };
let squad = [soldier(-3, 8), soldier(3, 8), soldier(0, 10, 3)];
const start = squad.map(s => Math.atan2(s.x - me.x, s.z - me.z));
let flanked = 0;
run(14, squad, w, me, 2, () => { for (let i = 0; i < 3; i++) flanked = Math.max(flanked, Math.abs(Math.atan2(squad[i].x - me.x, squad[i].z - me.z) - start[i])); });
assert.ok(memory.entrenched); assert.ok(squad.some(s => s.role === 'contourne')); assert.ok(squad.some(s => s.role === 'couvre'));
assert.ok(flanked > .9, `angle de contournement ${flanked.toFixed(2)}`); ok('répartit les rôles et prend à revers');
memory.reset(); squad = [soldier(-3, 8), soldier(3, 8), soldier(0, 10, 3)]; run(9, squad, w, me, 0);
assert.ok(squad.every(s => s.role !== 'contourne' || false)); ok('en facile, pas de contournement');

// 5. passage fréquenté : une partie des patrouilles vient le surveiller
memory.reset(); for (let i = 0; i < 100; i++) memory.seen({ x: 22, z: 22 }, .15);
assert.ok(memory.hotspot());
squad = Array.from({ length: 12 }, () => soldier(-20, -20));
run(60, squad, w, { x: 39, z: 39, alive: false });
const came = squad.filter(s => Math.hypot(s.x - 22, s.z - 22) < 14).length;
assert.ok(came >= 1 && came < 12, `${came} en renfort`); ok(`renforce la zone fréquentée (${came}/12)`);

// 6. attaques dans le dos : le champ de surveillance s'élargit
memory.reset(); assert.equal(memory.watchRear, false); memory.death({ x: 0, z: 0 }, { x: 0, z: 9 }, true); memory.death({ x: 5, z: 0 }, { x: 0, z: 9 }, true); assert.equal(memory.watchRear, true);
const behind = () => { const s = soldier(0, 0); s.heading = 0; s.setOrder({ type: 'hold', x: 0, z: 0, r: 0 }); run(1, [s], w, { x: 9, z: -1, alive: true }); return s.known; }; // joueur à 96° : hors du champ habituel
assert.ok(behind()); memory.reset(); assert.equal(behind(), null); ok('surveille ses arrières après des attaques dans le dos');

// 7. coéquipier abattu : les voisins cherchent d'où vient le tir
memory.reset(); b = soldier(0, 0); b.mateDown({ x: 10, z: 10 }); assert.ok(b.known && (b.state === 'alerte' || b.state === 'couverture')); ok('réagit à la perte d’un coéquipier');

// 8. isolé après des pertes : repli
memory.reset(); b = soldier(0, 0); b.heading = 0; b.setOrder({ type: "hold", x: 0, z: 0, r: 0 }); memory.death({ x: 3, z: 0 }, { x: 0, z: 10 }, false); memory.death({ x: -3, z: 0 }, { x: 0, z: 10 }, false);
let fled = false; run(3, [b], w, { x: 0, z: 10, alive: true }, 2, () => fled ||= b.state === 'repli'); assert.ok(fled); ok('se replie quand il reste seul');

// 9. les souvenirs s'estompent
memory.reset(); memory.death({ x: 0, z: 0 }, { x: 9, z: 9 }, false); const d0 = memory.dangerAt({ x: 0, z: 0 }); for (let i = 0; i < 600; i++) memory.tick(.5); assert.ok(memory.dangerAt({ x: 0, z: 0 }) < d0 * .05); ok('oublie avec le temps');
console.log('IA tactique : OK');
