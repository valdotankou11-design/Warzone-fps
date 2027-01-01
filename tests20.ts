// Année de l'événement (fuseau officiel, horloge serveur) et métamorphose des chiffres.
import assert from 'node:assert';
import { EVENT, eventYear, partyName, civil, syncClock, now } from './event.ts';
import { DIGITS, plan, Seg } from './yearplan.ts';

// passage à la nouvelle année à minuit de Douala (UTC+1), pas à minuit UTC ni à celui de l'appareil
assert.equal(eventYear(Date.parse('2027-12-31T22:59:59Z')), 2027);
assert.equal(eventYear(Date.parse('2027-12-31T23:00:00Z')), 2028);
assert.equal(civil(Date.parse('2027-12-31T23:00:00Z'), 'UTC').year, 2027);
for (const y of [2027, 2028, 2029, 2030, 2031, 2040, 2100]) assert.equal(eventYear(Date.parse(`${y}-06-15T12:00:00Z`)), y);
assert.equal(partyName(Date.parse('2027-12-31T12:00:00Z')), 'Réveillon 2028');
assert.equal(partyName(Date.parse('2028-01-02T12:00:00Z')), 'Réveillon 2028');
// horloge du serveur : deux appareils déréglés voient la même année
const server = Date.parse('2027-12-31T23:00:05Z');
for (const device of [server - 3 * 86400e3, server + 40 * 86400e3]) { syncClock(server, device); assert.ok(Math.abs(now() - (Date.now() + server - device)) < 50); }
syncClock(Date.now(), Date.now());
EVENT.yearOverride = 2035; assert.equal(eventYear(), 2035); EVENT.yearOverride = null;

// les dix chiffres existent et sont tous différents
assert.equal(Object.keys(DIGITS).length, 10);
assert.equal(new Set(Object.values(DIGITS).map(s => [...s].sort().join(''))).size, 10);
// les 100 transformations aboutissent exactement au chiffre visé
const styles = new Set<string>();
for (const a in DIGITS) for (const b in DIGITS) {
  const { style, steps } = plan(a, b); styles.add(style);
  const end = steps.filter(s => s.to).map(s => s.to as Seg).sort().join(''), start = steps.filter(s => s.from).map(s => s.from as Seg).sort().join('');
  assert.equal(end, [...DIGITS[b]].sort().join(''), `${a}→${b}`);
  assert.equal(start, [...DIGITS[a]].sort().join(''), `${a}→${b}`);
}
assert.deepEqual([...styles].sort(), ['drop', 'grow', 'morph', 'none']); // animations différentes selon les chiffres
assert.equal(plan('7', '8').style, 'grow'); assert.equal(plan('8', '7').style, 'drop'); assert.equal(plan('9', '0').style, 'morph');
console.log('OK année automatique');
