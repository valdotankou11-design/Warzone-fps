// Météo, heure et données de campagne
import assert from 'node:assert';
import { KINDS, LOOKS, pickWeather, clockFor, sunAt, sightFor, clockText, TIMES, WEATHERS } from './weather.ts';
import { INTEL, RADIO, CHAPTERS } from './story.ts';

let ok = 0; const test = (n: string, f: () => void) => { f(); ok++; console.log('ok', n); };
test('chaque météo a ses réglages et son nom de menu', () => { assert.equal(KINDS.length, WEATHERS.length - 1); for (const k of KINDS) assert.ok(LOOKS[k].sight > .4 && LOOKS[k].sight <= 1); });
test('météo choisie respectée, variable tirée selon la map', () => {
  assert.equal(pickWeather(0, 3), 'pluie'); assert.equal(pickWeather(1, 6), 'neige');
  for (let r = 0; r < 1; r += .05) { assert.notEqual(pickWeather(1, 0, () => r), 'neige'); assert.notEqual(pickWeather(0, 0, () => r), 'poussiere'); }
});
test('heures fixes et cycle', () => { assert.equal(TIMES.length, 5); assert.equal(clockFor(4).rate, 0); const c = clockFor(0, () => 0); assert.ok(c.rate > 0 && c.hour === 12);
  assert.ok(c.hour + c.rate * 420 > 17, 'une partie de 7 minutes atteint la fin de journée'); });
test('le soleil : plein jour à midi, nuit à 23 h, continu', () => {
  assert.ok(sunAt(12).day > .99 && sunAt(23).day < .01 && sunAt(23).night && !sunAt(12).night);
  for (let h = 0; h < 24; h += .05) assert.ok(Math.abs(sunAt(h + .05).day - sunAt(h).day) < .12, `saut à ${h}`);
  assert.equal(clockText(18.5), '18:30');
});
test('nuit et mauvais temps réduisent la vue des soldats', () => { assert.equal(sightFor('clair', 12), 1); assert.ok(sightFor('clair', 23) < .8); assert.ok(sightFor('brouillard', 23) >= .5); });
test('renseignements et radio de la mission 1', () => { assert.equal(new Set(INTEL.map(i => i.id)).size, 3); assert.ok(Object.values(RADIO).every(l => l.length)); assert.equal(CHAPTERS.length, 9); assert.equal(CHAPTERS.filter(c => c.playable).length, 1); });
console.log(`${ok} tests passés`);
