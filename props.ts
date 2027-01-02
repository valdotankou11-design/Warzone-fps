// Stockage, couverts, végétation, nuages, incendie + fusion du décor fixe
import { mesh, crateParts, barrelParts, containerParts, sandbagWall } from './crates';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, statics, box, baseMap, shape, G, collider, placed } from './world';
import { animateHeli } from './vehicles';
let seed = 7; const r = (a: number, b: number) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
function tree(x: number, z: number, s: number) {
  const k = Math.abs(Math.round(x * 3 + z)) % 3;
  shape(G.cyl, 0x5b3d26, x, s * 1.6, z, .2 * s, s * 3.2, .2 * s);
  shape(G.conifer, [0x24442a, 0x2d5232, 0x385f38][k], x, s * 3.25, z, 1.75 * s, 4.1 * s, 1.75 * s).rotation.y = x + z;
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; shape(G.cyl, 0x4e3624, x + Math.cos(a) * .22 * s, .08, z + Math.sin(a) * .22 * s, .1 * s, .16, .1 * s); }
}
for (let i = -44; i <= 44; i += 5.5) for (const s of [-44, 44]) { tree(s + r(-2, 2), i, r(1, 1.9)); tree(i, s + r(-2, 2), r(1, 1.9)); }
for (const [x, z] of [[-35, 9], [-31, 11], [-11, 34], [9, -35], [14, -33], [34, -9]]) { tree(x, z, r(.9, 1.3)); collider(x, z, .6, 3, .6); }
for (let i = 0; i < 420; i++) { const x = r(-39, 39), z = r(-39, 39); if (Math.abs(x) > 5 && Math.abs(z) > 4) shape(G.cone, i % 2 ? 0x6d8a3a : 0x8a9a48, x, .15, z, .12, r(.2, .45), .12); }
for (let i = 0; i < 45; i++) { const x = r(-39, 39), z = r(-39, 39); if (Math.abs(x) > 5 && Math.abs(z) > 4) shape(G.rock, 0x8b8578, x, .08, z, r(.1, .45), r(.08, .25), r(.1, .4)).rotation.y = r(0, 6); }
// conteneurs, caisses, barils et sacs de sable : collisions d'origine, modèles détaillés
for (const [x, z, c] of [[34, 20, 0x2f62a8], [34, 28, 0x9a4034], [-12, -17, 0x3f7a55], [11, 15, 0x9a4034]]) { collider(x, z, 2.8, 2.8, 6.2); mesh(containerParts(2.8, 2.8, 6.2, c), x, 0, z, baseMap); }
for (const [x, z] of [[-6, -9], [7, 5], [-9, 12], [-15, -27], [28, -27], [-28, -28], [15, 33]]) for (const [dx, dy, dz] of [[0, 0, 0], [1.5, 0, 0], [.7, 1, 0]]) { collider(x + dx, z + dz, 1.4, 1, 1.2, dy); mesh(crateParts(1.4, 1, 1.2, !dy), x + dx, dy, z + dz, baseMap); }
[[-8, -7], [-8.9, -7.6], [9, 3], [-12, 24], [13, -15], [14, -15.4], [31, 23]].forEach(([x, z], i) => { mesh(barrelParts(i % 2 ? 0x2d68ad : 0x9a4034), x, 0, z, baseMap, i * 1.7); collider(x, z, .8, 1.3, .8); });
for (const [x, z] of [[-6, -14], [-7, 6], [10, 9], [-15, 4], [14, -5], [8, -20]]) { collider(x, z, 4, 1.1, .9); mesh(sandbagWall(4, 3), x, 0, z, baseMap); }
for (const [x, z] of [[-3, 18], [3, 12], [-3, -20], [3, -10]]) { box(x, z, 2.6, .5, .8, 0xbdbab0); box(x, z, 2.6, .6, .4, 0xbdbab0, .5); for (let i = -1; i <= 1; i++) box(x + i * .8, z, .35, .5, .46, 0xc92f2f, .55, false); }
// clôture du parking
// la clôture arrête aussi le soldat, sauf au passage
collider(10, 14.5, .14, 1.8, 5); collider(10, 27, .14, 1.8, 10);
for (let z = 12; z <= 32; z += 2.5) { box(10, z, .14, 1.8, .14, 0x4b4f52, 0, false); if (z < 17 || z > 22) for (const y of [.8, 1.6]) box(10, z + 1.25, .06, .06, 2.5, 0x6b7074, y, false); }
for (let i = 0; i < 50; i++) { const b = box(r(-18, 18), r(-32, 30), r(.2, .8), .06, r(.1, .4), 0x6c6459, 0, false); b.rotation.y = r(0, 6); }

export function bake() {
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const o of [...statics.children] as THREE.Mesh[]) {
    if (!o.userData.hidden) {
      const g = placed(o);
      const m = o.material as THREE.Material; if (!groups.has(m)) groups.set(m, []); groups.get(m)!.push(g);
    }
    o.visible = false;
  }
  for (const [m, list] of groups) { const mesh = new THREE.Mesh(mergeGeometries(list)!, m); mesh.castShadow = mesh.receiveShadow = true; baseMap.add(mesh); }
}
// (les nuages sont dessinés par le ciel : atmosphere.ts)
const flames = [0xff6a00, 0xffa500, 0xffe060].map((c, i) => { const m = new THREE.Mesh(G.cone, new THREE.MeshBasicMaterial({ color: c })); m.position.set(-9 + i * .2, .8 - i * .15, -25); m.scale.set(.8 - i * .2, 1.8 - i * .4, .8 - i * .2); baseMap.add(m); return m; });
export function animateProps(t: number) { animateHeli(t); flames.forEach((f, i) => { f.scale.y = 1.8 - i * .4 + Math.sin(t * 13 + i * 2) * .25; f.rotation.y = t * (i + 1); }); }
