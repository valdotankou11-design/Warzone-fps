// Saisons : ouverture et verrouillage automatiques des maps de fête ; grenade tenue en main.
import assert from 'node:assert/strict';
import { mapOpen, XMAS, NEWYEAR } from './season.ts';
import { GrenadeHand, NADE, beepGap } from './grenade.ts';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const open = (map: number, list: [number, number, number][]) => list.map(([y, m, d]) => mapOpen(map, day(y, m, d)));
assert.deepEqual(open(XMAS, [[2026, 11, 30], [2026, 12, 1], [2026, 12, 31], [2027, 1, 30], [2027, 1, 31], [2027, 6, 15]]), [false, true, true, true, false, false]);
assert.deepEqual(open(NEWYEAR, [[2026, 12, 29], [2026, 12, 30], [2027, 1, 1], [2027, 2, 28], [2028, 2, 29], [2027, 3, 1], [2027, 7, 4]]), [false, true, true, true, true, false, false]);
for (let m = 0; m < 4; m++) assert.ok(mapOpen(m, day(2027, 7, 1)));
console.log('OK saisons');

const h = new GrenadeHand(); const run = (s: number) => { const beeps: number[] = []; let boom = false, t = 0; for (; t < s - 1e-9; t += .05) { const e = h.tick(.05); if (e.beep !== undefined) beeps.push(t); boom ||= !!e.boom; } return { beeps, boom }; };
assert.ok(h.equip()); assert.equal(h.release(), null); run(.3);
assert.ok(h.stow(), 'goupille en place : on peut ranger'); h.equip(); run(.3);
assert.ok(h.pin()); assert.ok(!h.stow(), 'dégoupillée : impossible de ranger');
const first = run(1.5); h.press(); run(2); assert.equal(h.power, 1); assert.ok(h.fuse < .6);
assert.notEqual(h.release(), null); run(NADE.swing + .1); assert.equal(h.phase, 'none');
assert.ok(first.beeps.length >= 2 && beepGap(.3) < beepGap(2) && beepGap(2) < beepGap(4), 'bips de plus en plus rapprochés');
h.equip(); run(.3); h.pin(); const kept = run(NADE.fuse + .2); assert.ok(kept.boom && h.phase === 'none', 'gardée trop longtemps : elle explose');
console.log('OK grenade en main');
