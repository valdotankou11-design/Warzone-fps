// Émotes : catalogue, déblocage, poses, emplacements de la roue
import assert from 'node:assert';
import { EMOTES, getEmote, unlocked, poseAt, loadSlots, saveSlots, assign, REST, SLOTS } from './emotes';

const none = () => 0, all = () => 99;
assert.equal(new Set(EMOTES.map(e => e.id)).size, EMOTES.length);
assert.equal(new Set(EMOTES.map(e => e.family)).size, 10, 'dix familles');
assert.ok(EMOTES.filter(e => unlocked(e, 1, none)).length >= 2, 'des émotes dès le niveau 1');
const bro = getEmote('brothers')!;
assert.ok(!unlocked(bro, 60, none) && unlocked(bro, 10, all), 'condition de camaraderie');
assert.equal(getEmote('__proto__'), undefined);
assert.ok(EMOTES.length >= 35 && EMOTES.filter(e => e.fx).length >= 20, 'large choix d’émotes à effets');
assert.ok(EMOTES.filter(e => unlocked(e, 6, none)).length >= 10, 'un vrai choix dès les premiers niveaux');
for (const e of EMOTES) {
  // départ et fin en posture de repos, valeurs finies, mains à portée de bras
  for (const t of [0, e.duration]) { const p = poseAt(e, t); assert.deepEqual(p.r, REST.r, e.id); assert.ok(Math.abs(p.y) < 1e-9 && Math.abs(Math.sin(p.yaw / 2)) < 1e-6, `${e.id} revient face à son orientation`); }
  let moved = 0;
  for (let t = 0; t <= e.duration; t += .05) {
    const p = poseAt(e, t);
    for (const v of [...p.r, ...p.l, ...p.legR, ...p.legL, ...p.up, ...p.head, p.y, p.yaw]) assert.ok(Number.isFinite(v), e.id);
    moved = Math.max(moved, Math.hypot(p.r[0] - REST.r[0], p.r[1] - REST.r[1], p.r[2] - REST.r[2]));
  }
  assert.ok(moved > .25, `${e.id} : mouvement visible`);
}
const mem = new Map<string, string>(), store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
const can = (e: typeof EMOTES[number]) => unlocked(e, 1, none);
let s = loadSlots(store, can);
assert.equal(s.length, SLOTS); assert.deepEqual(s.filter(Boolean), ['salute', 'hello'], 'les verrouillées n’entrent pas dans la roue');
assert.equal(assign(s, 2, 'flare', can), null, 'émote verrouillée refusée');
assert.equal(assign(s, 9, 'salute', can), null);
s = assign(s, 4, 'salute', can)!; assert.equal(s[4], 'salute'); assert.equal(s[0], null, 'déplacée, pas dupliquée');
saveSlots(store, s); assert.deepEqual(loadSlots(store, can), s, 'configuration conservée');
mem.set('wz-emotes', '{oups'); assert.equal(loadSlots(store, can).length, SLOTS);
// trousses des alliés IA
import { botShouldHeal } from './squad';
assert.ok(!botShouldHeal(.9, false, 9, 0), 'en bonne santé, il garde sa trousse');
assert.ok(botShouldHeal(.5, false, 2, 0), 'blessé et au calme');
assert.ok(!botShouldHeal(.5, true, .2, .5), 'au contact, il cherche d’abord un abri');
assert.ok(botShouldHeal(.5, true, .2, 2.5), 'coincé au contact, il n’attend pas indéfiniment');
assert.ok(botShouldHeal(.2, true, 0, 0), 'au plus mal, immédiatement');
console.log('Émotes : OK');
