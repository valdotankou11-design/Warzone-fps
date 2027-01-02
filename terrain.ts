// Sols texturés, routes, relief, enceinte
import * as THREE from 'three';
import { box, shape, G, scene } from './world';
import { weathered } from './surface';
function noise(base: string, rep: number, kind = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? '#0000001c' : '#ffffff18'; x.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t }); m.userData.kind = { value: kind }; return weathered(m);
}
box(0, 0, 80, 1, 80, 0, -1).material = noise('#b39c6e', 22);
const asphalt = noise('#5d5b57', 6, 1);
box(0, 0, 8, .02, 80, 0, 0, false).material = asphalt; box(0, 0, 80, .015, 6, 0, 0, false).material = asphalt;
for (let i = -38; i < 40; i += 4) if (Math.abs(i) > 4) { box(0, i, .2, .03, 1.8, 0xe5d9a0, 0, false); box(i, 0, 1.8, .03, .2, 0xe5d9a0, 0, false); }
const concrete = noise('#8f8d86', 3, 1);
for (const [x, z, w, d] of [[-23, -22, 20, 18], [23, -22, 20, 18], [22, 21, 24, 22]]) box(x, z, w, .025, d, 0, 0, false).material = concrete;
const grass = noise('#71813f', 2, 12);
for (const [x, z, w, d] of [[-33, 9, 11, 9], [-10, 33, 9, 10], [11, -34, 12, 9], [33, -8, 10, 9], [-10, -6, 7, 6]]) box(x, z, w, .02, d, 0, 0, false).material = grass;
// enceinte : muret + poteaux
for (const s of [-40, 40]) { box(0, s, 81, 2.4, 1, 0x9a968b); box(s, 0, 1, 2.4, 81, 0x9a968b); for (let i = -40; i <= 40; i += 5) { box(i, s, .25, 1.2, .25, 0x4b4f52, 2.4, false); box(s, i, .25, 1.2, .25, 0x4b4f52, 2.4, false); } box(0, s, 81, .08, .08, 0x4b4f52, 3.3, false); box(s, 0, .08, .08, 81, 0x4b4f52, 3.3, false); }
shape(G.box, 0x7d8250, 0, -1.2, 0, 300, .2, 300);
// collines hors enceinte et montagnes enneigées
for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, out = Math.max(58, 53 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))); shape(G.rock, i % 2 ? 0x6f7d45 : 0x80864e, Math.cos(a) * out, -2, Math.sin(a) * out, 11, 4 + (i % 4) * 1.5, 11).rotation.y = i; }
for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, h = 22 + (i * 7) % 20, x = Math.cos(a) * 115, z = Math.sin(a) * 115; shape(G.peak, i % 2 ? 0x4f6a86 : 0x607c97, x, h / 2 - 2, z, 28, h, 28).rotation.y = i * 1.7; shape(G.snowcap, 0xeef3f8, x, h / 2 - 2, z, 28, h, 28).rotation.y = i * 1.7; }
const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256; const k = sky.getContext('2d')!, gr = k.createLinearGradient(0, 0, 0, 256);
gr.addColorStop(0, '#2f6fc4'); gr.addColorStop(.6, '#9cccf0'); gr.addColorStop(1, '#dbe9ee'); k.fillStyle = gr; k.fillRect(0, 0, 4, 256);
const bg = new THREE.CanvasTexture(sky); bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg;
