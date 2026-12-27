// Stockage, couverts, végétation, nuages, incendie + fusion du décor fixe
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, statics, box, baseMap, shape, G, collider } from './world';
import { animateHeli } from './vehicles';
let seed = 7; const r = (a: number, b: number) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
function tree(x: number, z: number, s: number) {
  shape(G.cyl, 0x5b3d26, x, s, z, .25, s * 2, .25);
  for (let i = 0; i < 3; i++) shape(G.cone, [0x2f5d34, 0x376b3a, 0x427a40][i], x, s * (2 + i * .85), z, (1.7 - i * .4) * s, 1.8 * s, (1.7 - i * .4) * s);
}
for (let i = -44; i <= 44; i += 5.5) for (const s of [-44, 44]) { tree(s + r(-2, 2), i, r(1, 1.9)); tree(i, s + r(-2, 2), r(1, 1.9)); }
for (const [x, z] of [[-35, 9], [-31, 11], [-11, 34], [9, -35], [14, -33], [34, -9]]) { tree(x, z, r(.9, 1.3)); collider(x, z, .6, 3, .6); }
for (let i = 0; i < 420; i++) { const x = r(-39, 39), z = r(-39, 39); if (Math.abs(x) > 5 && Math.abs(z) > 4) shape(G.cone, i % 2 ? 0x6d8a3a : 0x8a9a48, x, .15, z, .12, r(.2, .45), .12); }
for (let i = 0; i < 45; i++) { const x = r(-39, 39), z = r(-39, 39); if (Math.abs(x) > 5 && Math.abs(z) > 4) shape(G.rock, 0x8b8578, x, .08, z, r(.1, .45), r(.08, .25), r(.1, .4)).rotation.y = r(0, 6); }
// conteneurs nervurés
for (const [x, z, c] of [[34, 20, 0x2f62a8], [34, 28, 0x9a4034], [-12, -17, 0x3f7a55], [11, 15, 0x9a4034]]) { box(x, z, 2.8, 2.8, 6.2, c); for (let d = -2.6; d <= 2.6; d += .65) box(x, z + d, 2.9, 2.6, .12, c, .1, false); }
// caisses militaires et bois
for (const [x, z] of [[-6, -9], [7, 5], [-9, 12], [-15, -27], [28, -27], [-28, -28], [15, 33]]) for (const [dx, dy, dz] of [[0, 0, 0], [1.5, 0, 0], [.7, 1, 0]]) { box(x + dx, z + dz, 1.4, 1, 1.2, dy ? 0x9b6b32 : 0x596a3c, dy); box(x + dx, z + dz, 1.44, .12, 1.24, 0x33291c, dy + .45, false); }
// barils
for (const [x, z] of [[-8, -7], [-8.9, -7.6], [9, 3], [-12, 24], [13, -15], [14, -15.4], [31, 23]]) { shape(G.cyl, seed % 2 ? 0x2d68ad : 0x9a4034, x, .65, z, .42, 1.3, .42); for (const y of [.35, .95]) shape(G.cyl, 0x222a33, x, y, z, .44, .08, .44); collider(x, z, .8, 1.3, .8); }
// sacs de sable et barrières béton
for (const [x, z] of [[-6, -14], [-7, 6], [10, 9], [-15, 4], [14, -5], [8, -20]]) { collider(x, z, 4, 1.1, .9); for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row % 2; i++) shape(G.rock, row % 2 ? 0xb29a68 : 0xc4ac78, x - 1.6 + i * .8 + row % 2 * .4, .2 + row * .36, z, .47, .24, .55); }
for (const [x, z] of [[-3, 18], [3, 12], [-3, -20], [3, -10]]) { box(x, z, 2.6, .5, .8, 0xbdbab0); box(x, z, 2.6, .6, .4, 0xbdbab0, .5); for (let i = -1; i <= 1; i++) box(x + i * .8, z, .35, .5, .46, 0xc92f2f, .55, false); }
// clôture du parking
for (let z = 12; z <= 32; z += 2.5) { box(10, z, .14, 1.8, .14, 0x4b4f52, 0, false); if (z < 17 || z > 22) for (const y of [.8, 1.6]) box(10, z + 1.25, .06, .06, 2.5, 0x6b7074, y, false); }
for (let i = 0; i < 50; i++) { const b = box(r(-18, 18), r(-32, 30), r(.2, .8), .06, r(.1, .4), 0x6c6459, 0, false); b.rotation.y = r(0, 6); }

export function bake() {
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const o of [...statics.children] as THREE.Mesh[]) {
    if (!o.userData.hidden) {
      o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
      const m = o.material as THREE.Material; if (!groups.has(m)) groups.set(m, []); groups.get(m)!.push(g);
    }
    o.visible = false;
  }
  for (const [m, list] of groups) { const mesh = new THREE.Mesh(mergeGeometries(list)!, m); mesh.castShadow = mesh.receiveShadow = true; baseMap.add(mesh); }
}
const cloud = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
for (let i = 0; i < 16; i++) { const a = r(0, 6.3), d = r(60, 100), y = r(32, 50); for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(G.ball, cloud); m.position.set(Math.cos(a) * d + j * 4, y + r(-1, 1), Math.sin(a) * d); m.scale.set(r(3, 6), r(1.5, 3), r(3, 5)); scene.add(m); } }
const flames = [0xff6a00, 0xffa500, 0xffe060].map((c, i) => { const m = new THREE.Mesh(G.cone, new THREE.MeshBasicMaterial({ color: c })); m.position.set(-9 + i * .2, .8 - i * .15, -25); m.scale.set(.8 - i * .2, 1.8 - i * .4, .8 - i * .2); baseMap.add(m); return m; });
export function animateProps(t: number) { animateHeli(t); flames.forEach((f, i) => { f.scale.y = 1.8 - i * .4 + Math.sin(t * 13 + i * 2) * .25; f.rotation.y = t * (i + 1); }); }
