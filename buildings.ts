// Hangar, entrepôt à quai, casernes, tours, poste de contrôle
import * as THREE from 'three';
import { box, shape, G, scene, collider, baseMap } from './world';
function sign(text: string, x: number, y: number, z: number, bg: string) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d')!;
  k.fillStyle = bg; k.fillRect(0, 0, 256, 128); k.fillStyle = '#fff'; k.font = '900 84px Impact,sans-serif'; k.textAlign = 'center'; k.fillText(text, 128, 95);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), new THREE.MeshLambertMaterial({ map: t })); m.position.set(x, y, z); baseMap.add(m);
}
// hangar voûté, ouvert vers le sud
for (const s of [-7, 7]) box(-24 + s, -23, .6, 4, 14, 0x6e7a70);
box(-24, -30, 14.6, 4, .6, 0x647067);
for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; shape(G.box, i % 2 ? 0x7d8a80 : 0x717d74, -24 - Math.cos(a) * 7, 4 + Math.sin(a) * 3.4, -23, .3, 2.2, 14.4).rotation.z = Math.atan2(Math.cos(a) * 3.4, Math.sin(a) * 7) + Math.PI / 2; }
for (let y = 0; y < 3; y++) box(-24, -30, 12 - y * 3.6, 1.1, .5, 0x647067, 4 + y * 1.1);
// voûte : collisions qui suivent l'arc, assez fines pour qu'on marche dessus
for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI, b = (i + 1) / 36 * Math.PI, x0 = -24 - Math.cos(a) * 7.1, x1 = -24 - Math.cos(b) * 7.1, y0 = 4 + Math.sin(a) * 3.4, y1 = 4 + Math.sin(b) * 3.4;
  collider((x0 + x1) / 2, -23, x1 - x0 + .04, Math.abs(y1 - y0) + .3, 14.4, Math.min(y0, y1) - .15); }
sign('A1', -24, 5, -29.6, '#3d463f');
// entrepôt avec quai surélevé et escalier
box(24, -30, 16, 6, .6, 0xa89f8c); for (const s of [-8, 8]) box(24 + s, -25, .6, 6, 10, 0xb4ab97);
for (const s of [-5.5, 5.5]) box(24 + s, -20, 5, 6, .6, 0xb4ab97);
box(24, -20, 6, 2.2, .6, 0xb4ab97, 3.8); box(24, -25, 17, .5, 11, 0x586670, 6);
box(24, -17.6, 16, .9, 4, 0x8f8d86);
for (const [i, h] of [[0, .6], [1, .3]]) box(24, -15.2 + i * .8, 4, h, .8, 0x7b7972);
box(24, -26, 14, .9, 6, 0x8f8d86);
sign('B2', 24, 5, -19.6, '#7a3b2e');
// casernes
for (const z of [15, 29]) {
  for (const s of [-4, 4]) box(-25, z + s, 11, 3.4, .4, 0xc3b594);
  box(-30.5, z, .4, 3.4, 8.4, 0xb3a586);
  for (const s of [-2.8, 2.8]) box(-19.5, z + s, .4, 3.4, 2.8, 0xc3b594);
  box(-19.5, z, .4, 1, 2.8, 0xc3b594, 2.4); box(-25, z, 12, .4, 9.4, 0x8a4b3a, 3.4); for (const [w, y] of [[7, 3.8], [4.4, 4.15], [1.8, 4.5]]) collider(-25, z, 12, .35, w, y); collider(-28, z - 1.5, .7, 1.4, .7, 4.1);
  for (const s of [-4.25, 4.25]) for (const x of [-28, -25, -22]) box(x, z + s, 1.3, .9, .08, 0x25333f, 1.3, false);
}
// tours de guet
for (const [x, z] of [[-35, -6], [35, 6], [13, 33]]) {
  for (const a of [-1.6, 1.6]) for (const b of [-1.6, 1.6]) box(x + a, z + b, .3, 7, .3, 0x6d5138);
  for (const y of [2.3, 4.6]) for (const s of [-1.6, 1.6]) { box(x, z + s, 3.4, .14, .14, 0x6d5138, y, false); box(x + s, z, .14, .14, 3.4, 0x6d5138, y, false); }
  box(x, z, 4.4, .3, 4.4, 0x8a6a48, 7, false); collider(x, z, 4.4, .3, 4.4, 7);
  for (const s of [-2.1, 2.1]) { box(x, z + s, 4.4, 1, .15, 0x6d5138, 7.3, false); box(x + s, z, .15, 1, 4.4, 0x6d5138, 7.3, false); }
  box(x, z, 5, .25, 5, 0x56663c, 9.6); for (const a of [-2, 2]) box(x + a, z + a, .15, 2.4, .15, 0x6d5138, 7.3, false);
}
// poste de contrôle
box(6.5, 25, 2.6, 2.8, 2.6, 0x8d9468); box(6.5, 25, 3.2, .25, 3.2, 0x3f4a2e, 2.8); box(5.15, 25, .08, .8, 1.8, 0x25333f, 1.4, false);
box(4.2, 22.5, .3, 1.2, .3, 0x333333);
for (let i = 0; i < 6; i++) box(3.6 - i * .7, 22.5, .7, .16, .16, i % 2 ? 0xffffff : 0xc92f2f, 1.2, false).rotation.z = .25;
collider(6.5, 25, 2.6, 2.8, 2.6);
