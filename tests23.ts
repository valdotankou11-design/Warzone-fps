// Repères tactiques : conversion carte ↔ monde (zoom, déplacement, limites) et validation.
import assert from 'node:assert';
import { newView, toWorld, toMap, zoomAt, pan, clampView, readMark, inside, MARKS, SIZE, SCALE } from './marks.ts';
const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const v = newView();
near(toWorld(v, .5, .5).x, 0); near(toWorld(v, 1, .5).x, SIZE / 2 / SCALE); near(toWorld(v, 0, 0).z, -SIZE / 2 / SCALE);
// aller-retour exact à tous les zooms et décalages
for (const zoom of [1, 1.5, 2, 4]) for (const [du, dv] of [[0, 0], [.2, -.3], [-.9, .9]]) {
  const view = pan(clampView({ cx: 0, cz: 0, zoom }), du, dv);
  for (const [x, z] of [[0, 0], [12, -7], [-38, 38]]) { const m = toMap(view, x, z), w = toWorld(view, m.u, m.v); near(w.x, x); near(w.z, z); }
}
// zoomer sous le doigt ne fait pas glisser le point visé
{ const view = newView(), before = toWorld(view, .7, .3); zoomAt(view, 2, .7, .3); const after = toWorld(view, .7, .3); near(after.x, before.x); near(after.z, before.z); }
// la vue reste sur la zone ; un point hors zone est reconnu
{ const view = pan({ cx: 0, cz: 0, zoom: 2 }, -9, -9); near(view.cx, SIZE / 2 / SCALE / 2); assert.ok(!inside(toWorld(newView(), 0, 0))); }
assert.equal(readMark({ x: 'a', z: 0 }), null); assert.equal(readMark({ x: NaN, z: 0 }), null);
assert.deepEqual(readMark({ x: 500, z: -3.456, kind: 'attack' }), { x: MARKS.limit, z: -3.46, kind: 'attack' });
assert.equal(readMark({ x: 0, z: 0, kind: '<script>' })!.kind, 'point');
console.log('OK repères');
