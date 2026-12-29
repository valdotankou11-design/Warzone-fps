// Économie et équipement : npx -y tsx tests10.ts
import assert from 'node:assert/strict';
import { Economy, matchReward, START_CREDITS, KEY } from './economy.ts';
import { ITEMS, SLOT_IDS, statsOf, cleanOutfit, packOutfit, unpackOutfit, DEFAULT_OUTFIT, getItem, itemsOf } from './catalog.ts';

const mem = () => { const m = new Map<string, string>(); let fail = false; return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (fail) throw new Error('plein'); m.set(k, v); }, break: () => { fail = true; }, map: m }; };

// catalogue : identifiants uniques, chaque emplacement a plusieurs choix, tenue de départ gratuite
assert.equal(new Set(ITEMS.map(i => i.id)).size, ITEMS.length);
for (const s of SLOT_IDS) { assert.ok(itemsOf(s).length >= 3, s); assert.equal(getItem(DEFAULT_OUTFIT[s].id)!.price, 0, s); }
// la tenue de départ ne change rien à l'équilibre d'origine
assert.deepEqual(statsOf(DEFAULT_OUTFIT), { armorStart: 0, protect: 0, speed: 0, reserve: 0, nades: 0, heal: 0, radar: 0, slots: 0 });
// bornes : aucun cumul ne rend invincible
for (const i of ITEMS.filter(i => i.fx)) { const s = statsOf({ ...cleanOutfit(null), [i.slot]: { id: i.id, finish: 'olive' } }); assert.ok(s.protect <= .1 && s.armorStart <= 25 && s.speed <= .08 && s.speed >= -.12); }

// réseau : aller-retour et rejet des valeurs inventées
assert.deepEqual(unpackOutfit(packOutfit(DEFAULT_OUTFIT)), DEFAULT_OUTFIT);
assert.deepEqual(unpackOutfit(['vest.god:gold', 'helmet.heavy:olive', 7, 'boots.ranger:neon']), cleanOutfit({ helmet: { finish: 'olive' }, boots: { id: 'boots.ranger', finish: 'neon' } })); // objet inconnu : celui de départ
assert.ok(packOutfit(DEFAULT_OUTFIT).every(s => s.length <= 64));

const store = mem(), bank = new Economy(store, () => 1);
assert.equal(bank.wallet.credits, START_CREDITS);
// achat
assert.ok(bank.buy('helmet.cap').ok); assert.equal(bank.wallet.credits, START_CREDITS - 80); assert.ok(bank.owns('helmet.cap'));
assert.equal(bank.buy('helmet.cap').ok, false); assert.equal(bank.wallet.credits, START_CREDITS - 80); // pas de double achat
assert.equal(bank.buy('vest.heavy').ok, false); // niveau requis
assert.equal(bank.buy('uniform.jacket').ok, false); // trop cher
assert.equal(bank.buy('nimporte.quoi').ok, false); assert.equal(bank.wallet.purchases.length, 1);
assert.equal(bank.equip('helmet', 'helmet.fast').ok, false); assert.ok(bank.equip('helmet', 'helmet.cap').ok);
assert.equal(bank.equip('helmet', 'helmet.cap', 'multi').ok, false); // finition non possédée
assert.equal(bank.equip('vest', 'helmet.cap').ok, false);
// récompenses : jamais deux fois la même partie
assert.equal(bank.award(500, 'partie', 'a'), 500); assert.equal(bank.award(500, 'partie', 'a'), 0); assert.equal(bank.award(-5, 'x'), 0); assert.equal(bank.award(NaN, 'x'), 0);
assert.equal(bank.award(200, 'partie', 'b'), 200); assert.equal(bank.level, 2);
// relance
const again = new Economy(store);
assert.equal(again.wallet.credits, bank.wallet.credits); assert.equal(again.wallet.outfit.helmet.id, 'helmet.cap'); assert.ok(again.owns('helmet.cap'));
// écriture impossible : rien n'est débité
const before = again.wallet.credits; store.break(); assert.equal(again.buy('helmet.boonie').ok, false); assert.equal(again.wallet.credits, before); assert.equal(again.owns('helmet.boonie'), false); assert.equal(again.award(10, 'x'), 0);
// sauvegarde abîmée
const bad = mem(); bad.map.set(KEY, '{"credits":-4,"owned":["vest.god",3],"outfit":5}'); const fixed = new Economy(bad);
assert.equal(fixed.wallet.credits, START_CREDITS); assert.ok(!fixed.owns('vest.god')); assert.deepEqual(fixed.wallet.outfit, cleanOutfit(null));
bad.map.set(KEY, 'pas du json'); assert.equal(new Economy(bad).wallet.credits, START_CREDITS);

// barème : participation exigée, défaite récompensée, victoire davantage, plafonds
assert.equal(matchReward({ seconds: 600, kills: 0, assists: 0, objectives: 0, won: false }).total, 0);
assert.equal(matchReward({ seconds: 20, kills: 9, assists: 0, objectives: 0, won: true }).total, 0);
const lose = matchReward({ seconds: 300, kills: 8, assists: 2, objectives: 1, won: false }).total, win = matchReward({ seconds: 300, kills: 8, assists: 2, objectives: 1, won: true }).total;
assert.ok(lose > 30 && lose < 60 && win === lose + 30);
assert.ok(matchReward({ seconds: 1e6, kills: 1e4, assists: 1e4, objectives: 1e4, won: true }).total <= 157);
console.log('Économie : OK');
