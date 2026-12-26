// Décor low-poly + fusion de la géométrie statique (beaucoup moins de draw calls)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, statics, box, shape, G } from './world';

const collider = (x: number, z: number, w: number, h: number, d: number) => { box(x, z, w, h, d, 0).userData.hidden = true; };
const r = (a: number, b: number) => a + Math.random() * (b - a);

function tree(x: number, z: number, s: number) {
  shape(G.cyl, 0x5b3d26, x, s, z, .25, s * 2, .25);
  for (let i = 0; i < 3; i++) shape(G.cone, [0x2f5d34, 0x376b3a, 0x427a40][i], x, s * (2 + i * .85), z, (1.7 - i * .4) * s, 1.8 * s, (1.7 - i * .4) * s);
}
for (let i = -36; i <= 36; i += 8) { tree(-37, i + r(-2, 2), r(1, 1.5)); tree(37, i + r(-2, 2), r(1, 1.5)); tree(i, -44, r(1.5, 2.2)); tree(i + 3, 44, r(1.5, 2.2)); }
for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, h = r(18, 34); shape(G.cone, i % 2 ? 0x54708c : 0x647f98, Math.cos(a) * 115, h / 2 - 2, Math.sin(a) * 115, r(22, 34), h, r(22, 34)); }
for (let i = 0; i < 40; i++) { const p = shape(G.rock, i % 3 ? 0x8f8062 : 0x6f8a45, r(-38, 38), .01, r(-38, 38), r(.4, 2.5), .05, r(.4, 2.5)); p.rotation.y = r(0, 6); }
shape(G.box, 0x7d8250, 0, -1.2, 0, 300, .2, 300);
// sacs de sable
for (const [x, z] of [[0, -12], [-3, 10], [10, 12], [-14, 0], [14, -2], [2, -28]])
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - (row % 2); i++) shape(G.rock, row % 2 ? 0xb29a68 : 0xc4ac78, x - 1.6 + i * .8 + (row % 2) * .4, .2 + row * .36, z, .47, .24, .55);
// barils
for (const [x, z] of [[-8, -7], [-8.9, -7.6], [9, 3], [-12, 24], [13, -24]]) { shape(G.cyl, 0x2d68ad, x, .65, z, .42, 1.3, .42); for (const y of [.35, .95]) shape(G.cyl, 0x1d3f6b, x, y, z, .44, .08, .44); collider(x, z, .8, 1.3, .8); }
// char
collider(17, 9, 4, 2, 7);
box(17, 9, 3.6, 1, 6.6, 0x55643a, .6, false); box(17, 9.4, 2.6, .8, 3, 0x49572f, 1.6, false);
const gunT = shape(G.cyl, 0x343d24, 17, 2, 5.6, .16, 4.6, .16); gunT.rotation.x = Math.PI / 2;
for (const x of [15.2, 18.8]) { box(x, 9, .7, .5, 6.8, 0x262a1c, .9, false); for (let z = 6.2; z < 12.5; z += 1.5) shape(G.cyl, 0x1a1c14, x, .6, z, .65, .75, .65).rotation.z = Math.PI / 2; }
// fenêtres et bandes des bâtiments
for (const [x, z] of [[-20, -18], [20, -14], [-22, 16], [21, 20]]) for (const s of [-5.3, 5.3]) { box(x, z + s, 10.2, .25, .1, 0x7d6e52, 3, false); for (const dx of [-3, 0, 3]) box(x + dx, z + s, 1.2, .9, .08, 0x25333f, 1.7, false); }
// antenne
for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(30 + dx, -30 + dz, .18, 14, .18, 0x7a8088, 0, false);
for (let y = 2; y < 15; y += 2) box(30, -30, 2.2, .12, 2.2, 0x9aa0a8, y, false);

export function bake() {
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const o of [...statics.children] as THREE.Mesh[]) {
    if (!o.userData.hidden) {
      o.updateMatrix();
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
      const m = o.material as THREE.Material; if (!groups.has(m)) groups.set(m, []); groups.get(m)!.push(g);
    }
    o.visible = false; // reste utilisable pour les collisions et les tirs
  }
  for (const [m, list] of groups) { const mesh = new THREE.Mesh(mergeGeometries(list)!, m); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); }
}

// ciel, nuages, incendie
const cloud = new THREE.MeshBasicMaterial({ color: 0xfff3dc, fog: false });
for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(G.rock, cloud); const a = r(0, 6.3), d = r(50, 100); m.position.set(Math.cos(a) * d, r(30, 45), Math.sin(a) * d); m.scale.set(r(4, 10), r(1, 2), r(3, 6)); scene.add(m); }
const flames = [0xff6a00, 0xffa500, 0xffe060].map((c, i) => { const m = new THREE.Mesh(G.cone, new THREE.MeshBasicMaterial({ color: c })); m.position.set(-5 + i * .2, .8 - i * .15, -22 + i * .25); m.scale.set(.8 - i * .2, 1.8 - i * .4, .8 - i * .2); scene.add(m); return m; });
const glow = new THREE.PointLight(0xff7a20, 20, 14); glow.position.set(-5, 1.5, -22); scene.add(glow);
export function animateProps(t: number) { flames.forEach((f, i) => { f.scale.y = 1.8 - i * .4 + Math.sin(t * 13 + i * 2) * .25; f.rotation.y = t * (i + 1); }); }
