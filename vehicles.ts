// Camions, blindé, char et hélicoptère
import * as THREE from 'three';
import { box, shape, G, scene, collider, baseMap } from './world';
const wheel = (x: number, z: number, r = .65) => { shape(G.cyl, 0x17181a, x, r, z, r, .5, r).rotation.z = Math.PI / 2; shape(G.cyl, 0x5b6046, x, r, z, r * .4, .54, r * .4).rotation.z = Math.PI / 2; };
function truck(x: number, z: number) {
  collider(x, z, 2.8, 3, 6.6);
  box(x, z, 2.4, .4, 6.4, 0x2b2e22, .8, false); box(x, z - 2.2, 2.6, 1.7, 1.8, 0x56633a, 1.2, false);
  box(x, z - 3.12, 2.2, .7, .06, 0x8fc0d8, 2, false); box(x, z - 3.4, 2.4, .7, .7, 0x4d5934, 1.1, false);
  box(x, z + 1.1, 2.7, .7, 4.2, 0x4d5934, 1.2, false); box(x, z + 1.1, 2.6, 1.3, 4, 0x7b7a52, 1.9, false);
  for (const s of [-1.3, 1.3]) for (const d of [-2.4, .9, 2.4]) wheel(x + s, z + d);
}
truck(17, 25); truck(22.5, 25);
// blindé
collider(29, 16, 3.2, 2.4, 5);
box(29, 16, 2.8, 1.2, 5, 0x66704a, .7, false); box(29, 16.3, 2.3, .8, 2.6, 0x5a643f, 1.9, false); box(29, 14.6, .2, .2, 2, 0x2b2e22, 2.2, false);
for (const s of [-1.5, 1.5]) for (const d of [-1.7, 0, 1.7]) wheel(29 + s, 16 + d, .6);
// char
collider(12, -27, 4, 2.4, 7);
box(12, -27, 3.6, 1, 6.6, 0x55643a, .6, false); box(12, -27.4, 2.6, .8, 3, 0x49572f, 1.6, false);
shape(G.cyl, 0x343d24, 12, 2, -23.8, .16, 4.6, .16).rotation.x = Math.PI / 2;
for (const s of [-1.8, 1.8]) { box(12 + s, -27, .7, .9, 6.8, 0x262a1c, .2, false); for (let d = -2.8; d <= 2.8; d += 1.4) wheel(12 + s * 1.05, -27 + d, .55); }
// hélicoptère en vol (non fusionné car animé)
const heli = new THREE.Group(), body = new THREE.Group(), rotor = new THREE.Group(); baseMap.add(heli); heli.add(body, rotor);
shape(G.ball, 0x3f4a35, 0, 0, 0, 1.3, 1.1, 2.4, body); shape(G.ball, 0x8fc0d8, 0, .1, 1.6, .9, .7, .9, body);
shape(G.box, 0x3f4a35, 0, .2, -3.6, .35, .35, 3.6, body); shape(G.box, 0x2c3326, 0, .9, -5.2, .12, 1.4, .5, body);
for (const x of [-1, 1]) shape(G.box, 0x22261c, x, -1.3, 0, .14, .14, 3.4, body);
shape(G.box, 0x15171b, 0, 1.3, 0, 9, .07, .3, rotor); shape(G.box, 0x15171b, 0, 1.3, 0, .3, .07, 9, rotor);
export function animateHeli(t: number) { const a = t * .12; heli.position.set(Math.cos(a) * 34, 19, Math.sin(a) * 34); heli.rotation.y = -a; rotor.rotation.y = t * 22; }
