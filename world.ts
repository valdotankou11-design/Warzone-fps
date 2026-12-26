import * as THREE from 'three';
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7fb4ea); scene.fog = new THREE.Fog(0xbdd6ea, 45, 170);
scene.add(new THREE.HemisphereLight(0xdcefff, 0x8a7550, 1.6));
const sun = new THREE.DirectionalLight(0xffe2b0, 2); sun.position.set(20, 40, 10); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 }); sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
export const solids: THREE.Mesh[] = [], boxes: THREE.Box3[] = [];
const geo = new THREE.BoxGeometry(1, 1, 1), mats = new Map<number, THREE.Material>();
export const mat = (c: number) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial({ color: c, flatShading: true })).get(c)!;
export const statics = new THREE.Group(); scene.add(statics);
export const G = { box: geo, cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cone: new THREE.ConeGeometry(1, 1, 7), rock: new THREE.DodecahedronGeometry(1), ball: new THREE.IcosahedronGeometry(1, 1) };
export function shape(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number, parent: THREE.Object3D = statics) {
  const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); parent.add(m); return m;
}
export function box(x: number, z: number, w: number, h: number, d: number, c: number, y = 0, solid = true, parent: THREE.Object3D = statics) {
  const m = new THREE.Mesh(geo, mat(c)); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true; parent.add(m);
  if (solid) { m.updateMatrixWorld(); solids.push(m); boxes.push(new THREE.Box3().setFromObject(m)); }
  return m;
}
box(0, 0, 80, 1, 80, 0xb59a6c, -1);
box(0, 0, 8, 0.02, 80, 0x6b675f, 0, false);
for (const s of [-40, 40]) { box(0, s, 81, 4, 1, 0x9a968b); box(s, 0, 1, 4, 81, 0x9a968b); }
// bâtiments ouverts : porte côté route, toit
for (const [x, z] of [[-20, -18], [20, -14], [-22, 16], [21, 20]]) {
  const f = x < 0 ? 5 : -5;
  box(x, z - 5, 10, 4, .5, 0xc9b99a); box(x, z + 5, 10, 4, .5, 0xc9b99a); box(x - f, z, .5, 4, 10, 0xbba98a);
  for (const s of [-3.25, 3.25]) box(x + f, z + s, .5, 4, 3.5, 0xc9b99a);
  box(x, z, 11, .4, 11, 0x8a4b3a, 4);
}
// caisses, sacs de sable, conteneurs
for (const [x, z] of [[-6, -8], [7, 4], [-9, 12], [11, -26], [3, 27], [-12, -30]]) { box(x, z, 1.4, 1.4, 1.4, 0x9b6b32); box(x + 1.5, z, 1.4, 1, 1.4, 0xb07c3c); }
for (const [x, z] of [[0, -12], [-3, 10], [10, 12], [-14, 0], [14, -2], [2, -28]]) box(x, z, 4, 1.1, 1, 0xc7ab78).userData.hidden = true;
box(-11, -16, 3, 3, 7, 0x2f62a8); box(12, 27, 7, 3, 3, 0x2f62a8); box(30, 2, 3, 3, 8, 0x8d3b30);
// véhicule et tour
box(6, -18, 3, 1.3, 5, 0x55603a, .5); box(6, -19, 2.8, 1.1, 2.4, 0x465032, 1.8);
for (const sx of [-1.6, 1.6]) for (const sz of [-1.6, 1.6]) box(6 + sx, -18 + sz, .5, 1, 1, 0x1b1b1b);
for (const sx of [-2, 2]) for (const sz of [-2, 2]) box(-30 + sx, -2 + sz, .4, 7, .4, 0x6d5138);
box(-30, -2, 5, .4, 5, 0x6d5138, 7); box(-30, -2, 6, .3, 6, 0x8a4b3a, 9.5, false);
