// Équipe : inventaire de trousses, transferts, anti-abus
import assert from 'node:assert/strict';
import { Medkits, giveKits, AmmoLedger, Threats, MED, SHARE, condition } from './squad.ts';
import { Arsenal } from './arsenal.ts';
import { HealingSystem } from './healing.ts';
import { Health } from './health.ts';
import { TITLES } from './titles.ts';

const done = (k: Medkits) => k.tick(MED.time + .1);
const a = new Medkits(), b = new Medkits(); a.reset(); b.reset(0);
assert.equal(a.n, MED.start);
// ramasser ne soigne pas, et ne dépasse pas la capacité
const h = new HealingSystem(), kit = h.add(0, 0, { amount: 40, charges: 1, restock: 30 }), me = new Health(); me.damage(50);
assert.ok(h.take(kit) && a.add()); assert.equal(me.hp, 50); assert.ok(!h.take(kit));
while (a.add()); assert.equal(a.n, MED.max);
// utilisation volontaire : durée, interruption sans perte, santé pleine refusée
assert.equal(a.start(100, 100), 'full');
assert.equal(a.start(50, 100), 'ok'); assert.equal(a.start(50, 100), 'busy'); assert.equal(a.tick(1), null); assert.ok(a.cancel()); assert.equal(a.n, MED.max);
assert.equal(b.start(50, 100), 'none');
a.start(50, 100); assert.ok(done(a)); assert.equal(a.n, MED.max - 1);
// transfert : réellement déduit et ajouté, jamais plus que possédé ou que la place
assert.equal(giveKits(a, b, 'a', 'b', 9), 2); assert.equal(a.n, 0); assert.equal(b.n, 2); assert.equal(giveKits(a, b, 'a', 'b', 1), 0);
// le mérite arrive à l'usage, avec « sauvetage » si le receveur était en danger
b.start(20, 100); assert.deepEqual(done(b), { from: 'a', rescue: true });
// rendre une trousse efface le mérite
assert.equal(giveKits(b, a, 'b', 'a', 1), 1); a.start(50, 100); assert.deepEqual(done(a), { from: null, rescue: false });
// la trousse en cours d'utilisation ne peut pas être donnée
b.reset(1); a.reset(0); b.start(50, 100); assert.equal(giveKits(b, a, 'b', 'a', 1), 0);

const l = new AmmoLedger();
assert.ok(l.give('a', 'b', .1, 0), 'don utile');
assert.ok(!l.give('a', 'b', .1, 5), 'à répétition');
assert.ok(!l.give('b', 'a', .1, 10), 'retour immédiat');
assert.ok(!l.give('a', 'c', .9, 10), 'receveur déjà approvisionné');
assert.ok(l.give('a', 'b', .1, 10 + SHARE.giveBack + 1));

const t = new Threats(); t.hit('e', 'ally', 0);
assert.deepEqual(t.kill('e', 'me', 1, () => true), { protect: true, cover: true });
assert.deepEqual(t.kill('e', 'me', 1, () => true), { protect: false, cover: false });
t.hit('e', 'ally', 0); assert.equal(t.kill('e', 'me', 60, () => false).protect, false);

const g = new Arsenal(), before = g.res[0], ammo = '7,62 × 39 mm';
assert.equal(g.shareable(ammo), before); g.spend(ammo, 30); assert.equal(g.res[0], before - 30); g.spend(ammo, 9999); assert.equal(g.shareable(ammo), 0);

assert.equal(condition(100, 100, true), 'ok'); assert.equal(condition(45, 100, true), 'low'); assert.equal(condition(10, 100, true), 'danger'); assert.equal(condition(50, 100, false), 'down');
for (const stat of ['medGiven', 'ammoGiven', 'rescues', 'protects', 'covers']) assert.ok(TITLES.some(x => x.stat === stat), stat);
console.log('Équipe : OK');
