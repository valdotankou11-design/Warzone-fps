// Interactions et contenu de campagne : npx -y tsx tests11.ts
import assert from 'node:assert/strict';
import { Interactions } from './interact.ts';
import { CHAPTERS } from './story.ts';

const use = new Interactions(); let done = 0, open = false;
use.add({ id: 'porte', x: 0, z: -2, reach: 2.5, label: () => done ? null : 'Ouvrir', blocked: () => open ? null : 'Il manque le code', act: () => { done++; } });
assert.equal(use.nearest(0, 5, 0), undefined);                 // trop loin
assert.equal(use.nearest(0, 0, Math.PI), undefined);           // dos tourné
assert.equal(use.nearest(0, 0, 0)?.id, 'porte');
assert.deepEqual(use.use(0, 0, 0), { ok: false, why: 'Il manque le code' }); assert.equal(done, 0);
open = true; assert.equal(use.use(0, 0, 0).ok, true); assert.equal(done, 1);
assert.equal(use.use(0, 0, 0).ok, false); assert.equal(done, 1); // déjà fait : plus rien à proposer
assert.equal(CHAPTERS.length, 9); assert.equal(new Set(CHAPTERS.map(c => c.id)).size, 9); assert.equal(CHAPTERS.filter(c => c.playable).length, 1);
for (const c of CHAPTERS) assert.ok(c.title && c.context && c.briefing && c.goals.length && c.success && c.reward, c.id);
console.log('Interactions et campagne : OK');
