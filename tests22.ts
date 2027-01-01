// Arbitrage serveur : impulsions comptées, hauteur et durée de vol bornées.
import assert from 'node:assert';
import { THRUST, groundOf, newJet, boost, fly, recharge } from './thrust.ts';
import { newWatch, watchBoost, watchMove, watchTick } from './thrustwatch.ts';
import { BASE_GROUND } from './basebox.ts';

const flat = groundOf([]);
// un vol honnête, envoyé à 15 Hz avec un enchaînement de quatre impulsions, n'est jamais corrigé
for (const [gap, jitter] of [[.34, 0], [.45, .06], [.7, .1]]) {
  const j = newJet(), p = { x: 0, z: 0 }, w = newWatch(); let t = 0, next = 0, sent = 0, fixes = 0, n = 0;
  do {
    if (t >= next && boost(j, 0, -1)) { n++; next = t + gap; assert.ok(!watchMove(w, p.x, j.y, p.z, t + jitter, flat).fix); assert.ok(watchBoost(w, t + jitter, 0, -1), `impulsion ${n}`); }
    recharge(j, 1 / 60); watchTick(w, 1 / 60); fly(j, p, 0, -1, 1 / 60, flat); t += 1 / 60;
    if ((sent += 1 / 60) >= 1 / 15) { sent = 0; if (watchMove(w, p.x, j.y, p.z, t + jitter * Math.sin(t * 9), flat).fix !== undefined) fixes++; }
  } while (j.air);
  assert.equal(n, THRUST.maxBoosts); assert.equal(fixes, 0, `corrections ${fixes} (${gap})`);
}
// tricheries
{ const w = newWatch(); assert.ok(watchMove(w, 0, 8, 0, 1, flat).fix! <= 0.01, 'monter sans impulsion'); }
{ const w = newWatch(); let ok = 0; for (let i = 0; i < 30; i++) if (watchBoost(w, i * .01)) ok++; assert.equal(ok, 1, 'rafale d’impulsions'); }
{ const w = newWatch(); let ok = 0; watchMove(w, 0, 2, 0, 0, flat); for (let i = 0; i < 12; i++) { watchTick(w, .4); watchMove(w, 0, 2.5, 0, i * .4, flat); if (watchBoost(w, i * .4)) ok++; } assert.ok(ok <= THRUST.maxBoosts, `${ok}`); }
{ const w = newWatch(); watchBoost(w, 0); let y = 2, forced = -1; for (let t = .1; t < 6; t += .066) { const r = watchMove(w, 0, y, 0, t, flat); if (r.fix !== undefined) { forced = t; y = r.fix; break; } } assert.ok(forced > 0 && forced < 3.5 && y === 0, `vol stationnaire ${forced}`); }
// chute haute : vitesse d'impact calculée par le serveur
{ const w = newWatch(); w.jet.air = true; w.y = w.peak = 9; w.ceil = 10; w.until = 20; w.apexAt = 0; const r = watchMove(w, 0, 0, 0, 1, flat); assert.ok(r.impact! > THRUST.safeImpact); }
// collisions de la Base connues du serveur : sol libre au centre, toit d'une caserne praticable
assert.equal(BASE_GROUND.support(0, 34, 0), 0);
assert.ok(BASE_GROUND.support(-25, 15, 5) > 3.5, 'toit de caserne');
assert.ok(BASE_GROUND.support(-35, -6, 9) > 7, 'plate-forme de tour');
console.log('OK arbitrage serveur');
