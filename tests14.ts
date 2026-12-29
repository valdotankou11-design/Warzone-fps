// Carrière : niveaux, grades, titres, récompenses uniques. npx -y tsx tests14.ts
import assert from 'node:assert/strict';
import { Progression, xpFor, levelOf, rankIndex, RANKS, matchXp, cleanTag, shopTier, SHOP_GATE, MAX_LEVEL, KEY } from './progression.ts';
import { TITLES, TIERS, tierOf } from './titles.ts';
import { Exploits, endingAdds } from './exploits.ts';

// courbe : chaque niveau coûte plus que le précédent, plafond tenu
for (let l = 2; l < MAX_LEVEL; l++) assert.ok(xpFor(l + 1) - xpFor(l) > xpFor(l) - xpFor(l - 1));
assert.equal(levelOf(0), 1); assert.equal(levelOf(xpFor(5) - 1), 4); assert.equal(levelOf(xpFor(5)), 5); assert.equal(levelOf(1e12), MAX_LEVEL);
assert.equal(rankIndex(1), 0); assert.equal(rankIndex(MAX_LEVEL), RANKS.length - 1);
assert.equal(shopTier(1), 1); SHOP_GATE.forEach((g, t) => t > 1 && assert.equal(shopTier(g), t));
// participation : rien pour une partie trop courte ou inactive
assert.deepEqual(matchXp({ seconds: 20, kills: 9, assists: 0, objectives: 0, won: true }), []);
assert.deepEqual(matchXp({ seconds: 600, kills: 0, assists: 0, objectives: 0, won: false }), []);
const best = matchXp({ seconds: 9999, kills: 999, assists: 99, objectives: 99, won: true }).reduce((n, l) => n + l[1], 0);
assert.equal(best, 990);

const mem = new Map<string, string>(), store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
const c = new Progression(store);
// expérience versée une seule fois par partie
assert.equal(c.gain(500, 'a').xp, 500); assert.equal(c.gain(500, 'a').xp, 0); assert.deepEqual(c.gain(600, 'b').levels, [3]);
assert.equal(c.data.history.length, 2);
// titres : verrouillé, palier, pas de doublon, équipement
assert.equal(c.equip('marksman'), false);
assert.equal(c.count({ headshots: 24 }).length, 0);
assert.deepEqual(c.count({ headshots: 1 }).map(u => [u.id, u.tier]), [['marksman', 1]]);
assert.equal(c.count({ headshots: 1 }).length, 0);
assert.equal(c.equip('marksman'), true); assert.equal(c.tag.title, 'marksman'); assert.equal(c.tag.tier, 1);
c.count({ bestStreak: 9 }); c.count({ bestStreak: 3 }); assert.equal(c.stat('bestStreak'), 9); c.save();
const again = new Progression(store); assert.deepEqual(again.data, c.data);
assert.equal(again.equip(''), true); assert.equal(again.equip('rank'), true);
// sauvegarde illisible ou falsifiée : pas de plantage
mem.set(KEY, '{'); assert.equal(new Progression(store, undefined, 700).data.xp, 700);
mem.set(KEY, JSON.stringify({ xp: -5, equipped: 'boom' })); const bad = new Progression(store); assert.equal(bad.data.xp, 0); assert.equal(bad.data.equipped, 'rank');
// étiquette reçue du réseau
assert.deepEqual(cleanTag({ rank: 99, title: '<b>', tier: 50 }), { rank: 0, title: '', tier: 0 });
assert.deepEqual(cleanTag({ rank: 3, title: 'marksman', tier: 2 }), { rank: 3, title: 'marksman', tier: 2 });
// catalogue cohérent
assert.equal(new Set(TITLES.map(t => t.id)).size, TITLES.length);
for (const t of TITLES) { assert.ok(t.tiers.length <= TIERS.length && t.tiers.every((v, i) => !i || v > t.tiers[i - 1]), t.id); assert.equal(tierOf(t, 0), 0); }

// compteurs d'une élimination
const e = new Exploits(), foe = {}, kill = (o = {}) => e.kill({ weapon: 'Précision', head: false, grenade: false, dist: 15, commander: false, hp: 100, victim: {}, ...o });
assert.equal(kill({ head: true, dist: 40 }).sniperHead, 1);
for (let i = 0; i < 3; i++) kill(); assert.equal(kill().streaks, 1);
e.death(foe); const back = kill({ victim: foe }); assert.equal(back.revenge, 1); assert.equal(back.bestStreak, 1); assert.equal(kill({ victim: foe }).revenge, undefined);
e.blast(true); const g1 = kill({ grenade: true, dist: 3, weapon: 'Grenade' }), g2 = kill({ grenade: true }), g3 = kill({ grenade: true }); e.blast(false);
assert.deepEqual([g1.multiGrenade, g2.multiGrenade, g3.multiGrenade, g1.close], [undefined, 1, undefined, undefined]);
assert.deepEqual(endingAdds({ participated: false, won: true, kills: 10, deaths: 0 }), {});
const end = endingAdds({ participated: true, won: true, kills: 6, deaths: 0, survival: true, waves: 8 });
assert.deepEqual([end.flawless, end.survivalWins, end.waves, end.comeback], [1, 1, 8, 0]);
console.log('Carrière : OK');
