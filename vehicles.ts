// Camions, blindé, char, pick-up et hélicoptère : modèles détaillés en pièces fusionnées (peu d'appels de dessin)
import * as THREE from 'three';
import { scene, collider, baseMap, G } from './world';
import { merge, Part } from './parts';
import { weathered } from './surface';

// matériau des objets du décor : couleurs par sommet, pluie et neige comprises
export const worldSolid = new THREE.MeshStandardMaterial({ vertexColors: true });
worldSolid.userData.perVertex = true; weathered(worldSolid);
export function model(parts: Part[], x = 0, z = 0, turn = 0, parent: THREE.Object3D = baseMap) {
  const m = new THREE.Mesh(merge(parts, false), worldSolid); m.position.set(x, 0, z); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const R = Math.PI / 2;
const BLACK = 0x17181a, DARK = 0x2b2e22, GLASS = 0x6f93a8, STEEL = 0x5d6266, RUBBER = 0x141517, LAMP = 0xfff1c4, TAIL = 0xb3261c, MUD = 0x6b5a3c;
// pneu cranté, jante, moyeu et boulons ; s = côté (-1 ou 1)
function wheel(x: number, y: number, z: number, r: number, s: number, hub = 0x5b6046): Part[] {
  const out: Part[] = [['cyl', RUBBER, x, y, z, r, .42, r, 0, 0, R], ['cyl', 0x222326, x + s * .2, y, z, r * .74, .05, r * .74, 0, 0, R], ['cyl', hub, x + s * .23, y, z, r * .5, .06, r * .5, 0, 0, R], ['cyl', DARK, x + s * .27, y, z, r * .16, .08, r * .16, 0, 0, R]];
  for (let i = 0; i < 6; i++) out.push(['box', STEEL, x + s * .27, y + Math.sin(i * 1.047) * r * .32, z + Math.cos(i * 1.047) * r * .32, .04, .05, .05]);
  for (let i = 0; i < 12; i++) { const a = i * .5236; out.push(['box', 0x0d0e0f, x, y + Math.sin(a) * r * .99, z + Math.cos(a) * r * .99, .4, .05, .14, R - a, 0, 0]); }
  return out;
}
// avant du véhicule vers -z
function truck(paint: number, cargo: number): Part[] {
  const p: Part[] = [['box', DARK, 0, .95, 0, 1.6, .28, 6.4], ['box', paint, 0, 1.95, -2.05, 2.5, 1.5, 1.6], ['box', paint, 0, 2.78, -2, 2.4, .2, 1.5], ['box', paint, 0, 1.45, -3.05, 2.2, .7, .6], ['box', DARK, 0, 1.4, -3.37, 1.5, .55, .06],
    ['box', DARK, 0, .95, -3.42, 2.6, .28, .28], ['box', MUD, 0, .8, -2.9, 2.3, .12, .6]];
  for (let i = -3; i <= 3; i++) p.push(['box', STEEL, i * .2, 1.4, -3.42, .06, .5, .03]);
  // pare-brise en deux vitres, portes, poignées, rétroviseurs, phares
  for (const s of [-.6, .6]) p.push(['box', GLASS, s, 2.3, -2.87, 1.05, .62, .05], ['box', BLACK, s, 2.56, -2.9, .9, .03, .03, 0, 0, s * .25]);
  for (const s of [-1, 1]) {
    p.push(['box', GLASS, s * 1.26, 2.3, -2.2, .04, .6, .9], ['box', DARK, s * 1.27, 1.65, -1.95, .02, 1.7, .04], ['box', DARK, s * 1.27, 1.65, -2.75, .02, 1.3, .04], ['box', BLACK, s * 1.29, 1.85, -2.05, .04, .07, .22],
      ['box', BLACK, s * 1.45, 2.3, -2.82, .3, .05, .05], ['box', BLACK, s * 1.6, 2.25, -2.82, .08, .45, .22], ['box', DARK, s * 1.2, .85, -2, .35, .08, 1], ['box', STEEL, s * .8, 1.45, -3.38, .3, .26, .06], ['box', LAMP, s * .8, 1.45, -3.42, .22, .18, .03],
      ['box', 0xe59a2a, s * 1.1, 1.45, -3.38, .12, .14, .04], ['box', TAIL, s * 1.05, 1.15, 3.23, .26, .16, .04], ['box', DARK, s * 1.32, 1.55, -2.55, .22, .1, 1.1]);
    for (const z of [-2.45, 1, 2.45]) p.push(...wheel(s * 1.2, .68, z, .68, s), ['box', DARK, s * 1.2, 1.42, z, .5, .07, 1.5]);
  }
  // benne : ridelles, arceaux et bâche
  p.push(['box', paint, 0, 1.3, 1.15, 2.5, .2, 4.2], ['box', paint, 0, 1.75, 3.2, 2.5, .7, .1]);
  for (const s of [-1, 1]) { p.push(['box', paint, s * 1.22, 1.75, 1.15, .1, .7, 4.2]); for (let z = -.8; z <= 3.1; z += .97) p.push(['box', DARK, s * 1.29, 1.75, z, .03, .68, .08]); }
  p.push(['box', cargo, 0, 2.5, 1.15, 2.42, .85, 4.1], ['box', cargo, 0, 3.02, 1.15, 2.1, .2, 4.1]);
  for (let z = -.85; z <= 3.2; z += 1.34) p.push(['box', 0x4a4a34, 0, 2.55, z, 2.48, .95, .08]);
  // réservoir, échappement, roue de secours, jerricans
  p.push(['cyl', STEEL, -1.15, 1, -.4, .34, 1.1, .34, R], ['cyl', BLACK, .95, 2.4, -1.15, .08, 1.9, .08], ['cyl', RUBBER, 0, 2.05, -1.12, .55, .3, .55, R]);
  for (const z of [-.5, -.1]) p.push(['box', 0x3f4a2e, 1.2, 1.1, z, .25, .6, .34]);
  return p;
}
function apc(): Part[] {
  const paint = 0x66704a, top = 0x5a643f;
  const p: Part[] = [['box', paint, 0, 1.3, .15, 2.7, .95, 4.6], ['box', paint, 0, 1.25, -2.35, 2.5, .6, 1.1, .5], ['box', top, 0, 1.95, .5, 2.3, .45, 3.1], ['box', top, 0, 2.32, .2, 1.3, .35, 1.3], ['cyl', DARK, 0, 2.5, .2, .55, .12, .55],
    ['box', BLACK, 0, 2.38, -1.1, .14, .14, 1.6], ['box', DARK, 0, 2.38, -.45, .3, .26, .5], ['box', DARK, 0, .75, 0, 2.2, .3, 4.8]];
  for (const s of [-.55, .55]) p.push(['box', GLASS, s, 1.78, -1.95, .7, .3, .08, -.45], ['box', LAMP, s * 1.9, 1.35, -2.72, .22, .18, .1]);
  for (const s of [-1, 1]) {
    p.push(['box', top, s * 1.38, 1.55, .9, .05, .7, .9], ['box', BLACK, s * 1.42, 1.55, 1.2, .04, .07, .2], ['box', DARK, s * 1.38, 1.75, -.5, .05, .18, .5], ['box', TAIL, s, 1.5, 2.47, .2, .14, .04], ['box', BLACK, s * 1.55, 1.95, -1.6, .06, .35, .18]);
    for (let z = -.9; z <= 2; z += .5) p.push(['ball', STEEL, s * 1.37, 1.15, z, .04, .04, .04]);
    for (const z of [-1.75, -.55, .65, 1.85]) p.push(...wheel(s * 1.42, .6, z, .6, s));
  }
  p.push(['cyl', 0x33352f, .9, 2.9, 1.6, .02, 1.5, .02], ['box', 0x3f4a2e, -.6, 2.3, 1.7, .7, .25, .5]);
  return p;
}
function tank(): Part[] {
  const paint = 0x55643a, top = 0x49572f;
  const p: Part[] = [['box', paint, 0, 1.05, 0, 2.7, .75, 6.2], ['box', paint, 0, 1.15, -3.15, 2.7, .45, .9, .6], ['box', top, 0, 1.75, .4, 2.6, .65, 2.9], ['box', top, 0, 1.72, -1.2, 1.9, .55, .7, .45], ['box', top, 0, 1.8, 2.05, 2.2, .5, .7],
    ['cyl', 0x343d24, 0, 1.8, -3.3, .14, 3.9, .14, R], ['cyl', DARK, 0, 1.8, -5.15, .2, .45, .2, R], ['cyl', DARK, 0, 1.8, -1.6, .3, .55, .3, R], ['cyl', top, -.65, 2.2, .8, .45, .25, .45], ['cyl', DARK, -.65, 2.35, .8, .4, .07, .4],
    ['box', BLACK, -.65, 2.55, .35, .1, .12, .9], ['cyl', 0x33352f, 1, 2.9, 1.7, .02, 1.7, .02], ['box', GLASS, .55, 2.14, -.7, .35, .14, .2]];
  for (let i = -3; i <= 3; i++) p.push(['box', 0x3f4a2e, i * .3, 2.12, 1.6, .2, .08, .8]);
  for (const s of [-1, 1]) {
    p.push(['box', paint, s * 1.65, 1.5, 0, .75, .1, 6.6], ['box', top, s * 2, 1.3, .2, .06, .45, 5], ['box', RUBBER, s * 1.65, 1.12, 0, .62, .14, 6.2], ['box', RUBBER, s * 1.65, .1, 0, .62, .16, 5.2], ['box', LAMP, s * 1, 1.45, -3.15, .2, .16, .1], ['box', TAIL, s * 1.1, 1.3, 3.13, .2, .12, .04], ['box', 0x3f4a2e, s * 1.45, 1.72, 2.1, .25, .4, .9]);
    for (const [z, r, y] of [[-3, .38, .65], [-2.1, .5, .52], [-1.05, .5, .52], [0, .5, .52], [1.05, .5, .52], [2.1, .5, .52], [3, .38, .65]] as const) p.push(['cyl', 0x3a4228, s * 1.65, y, z, r, .5, r, 0, 0, R], ['cyl', DARK, s * 1.91, y, z, r * .35, .06, r * .35, 0, 0, R]);
    for (let z = -3; z <= 3; z += .32) p.push(['box', 0x222326, s * 1.65, 1.19, z, .66, .05, .14], ['box', 0x222326, s * 1.65, .02, z * .85, .66, .05, .14]);
  }
  return p;
}
// pick-up civil et épave, pour les autres maps
export function pickupTruck(paint: number, wrecked = false): Part[] {
  const glass = wrecked ? 0x1c1d1e : GLASS, p: Part[] = [['box', DARK, 0, .6, 0, 1.5, .2, 4.4], ['box', paint, 0, 1.05, -1.55, 1.9, .55, 1.3], ['box', paint, 0, 1.05, .1, 1.9, .6, 2], ['box', paint, 0, 1.75, -.25, 1.8, .1, 1.3], ['box', glass, 0, 1.55, -.92, 1.65, .55, .05, -.4],
    ['box', paint, 0, .95, 1.6, 1.9, .2, 1.4], ['box', paint, 0, 1.2, 2.3, 1.9, .45, .08], ['box', DARK, 0, .75, -2.25, 1.95, .22, .15]];
  for (const s of [-1, 1]) {
    p.push(['box', paint, s * .9, 1.2, 1.6, .1, .45, 1.4], ['box', glass, s * .88, 1.55, -.2, .04, .42, 1], ['box', paint, s * .9, 1.55, .35, .08, .45, .14], ['box', BLACK, s * 1.05, 1.45, -.9, .22, .16, .08], ['box', DARK, s * .96, 1.05, -.1, .02, .55, .03],
      ['box', wrecked ? 0x2a2a2a : LAMP, s * .65, 1.1, -2.22, .3, .2, .05], ['box', TAIL, s * .75, 1.15, 2.36, .18, .2, .03]);
    for (const z of [-1.5, 1.45]) p.push(...(wrecked && s > 0 && z > 0 ? [['cyl', 0x3a3a3c, s, .3, z, .22, .3, .22, 0, 0, R] as Part] : wheel(s * .95, .45, z, .45, s, 0x9a9c9e)));
  }
  if (wrecked) p.push(['rock', 0x6b3f28, .3, 1.35, -1.7, .5, .18, .4], ['rock', 0x2a2522, -.4, 1.4, -1.3, .35, .2, .3], ['box', 0x6b3f28, -.96, 1, .5, .02, .5, .8]);
  return p;
}
function stencil(text: string, x: number, y: number, z: number, turn: number) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const k = c.getContext('2d')!;
  k.fillStyle = '#e8e4d2'; k.font = '900 44px "Saira Condensed",Impact,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .35), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = turn; m.raycast = () => {}; baseMap.add(m);
}

// véhicules de la base : mêmes emprises qu'avant (les couverts ne changent pas)
for (const x of [17, 22.5]) { collider(x, 25, 2.8, 3, 6.6); model(truck(0x56633a, 0x7b7a52), x, 25); for (const s of [-1, 1]) stencil('VG-0' + (x < 20 ? 1 : 2), x + s * 1.31, 1.9, 26.2, s * R); }
collider(29, 16, 3.2, 2.4, 5); model(apc(), 29, 16); for (const s of [-1, 1]) stencil('★ 14', 29 + s * 1.43, 1.35, 17.2, s * R);
collider(12, -27, 4, 2.4, 7); model(tank(), 12, -27, Math.PI); for (const s of [-1, 1]) stencil('KESSAR 7', 12 + s * 2.04, 1.3, -27, s * R);

// ───── hélicoptère : origine au niveau des patins, nez vers +z ─────
export function buildHeli() {
  const paint = 0x47513a, top = 0x3b442f;
  const hull: Part[] = [['ball', paint, 0, 1.5, .2, 1.15, .95, 2.1], ['box', paint, 0, 1.35, -.3, 1.9, 1.3, 1.9], ['ball', GLASS, 0, 1.62, 1.35, .92, .66, 1.05], ['box', top, 0, 2.18, 1.35, .08, .1, 1.5, .35], ['box', top, 0, 2.38, -.3, 1.3, .45, 1.7], ['cyl', STEEL, 0, 2.75, -.1, .16, .5, .16],
    ['box', paint, 0, 1.75, -2.5, .55, .55, 2.6], ['box', paint, 0, 1.85, -4.4, .32, .32, 1.6], ['box', top, 0, 2.45, -5.1, .1, 1.35, .6, -.35], ['box', top, 0, 1.85, -4.6, 1.7, .07, .45], ['cyl', BLACK, .72, 2.35, -1, .16, .5, .16, R], ['cyl', BLACK, -.72, 2.35, -1, .16, .5, .16, R],
    ['box', STEEL, 0, .72, 1.5, .3, .14, .5], ['ball', BLACK, 0, .68, 1.75, .16, .16, .16], ['cyl', 0x33352f, 0, 2.3, -3.2, .02, .6, .02]];
  for (const s of [-1, 1]) {
    hull.push(['box', GLASS, s * .97, 1.6, .35, .04, .55, .65], ['box', BLACK, s * .98, 1.35, -.45, .02, 1.05, 1], ['box', paint, s * .99, 1.35, -1.15, .06, 1.05, .5], ['box', STEEL, s * .99, 1.95, -.4, .06, .07, 1.7],
      ['cyl', BLACK, s * 1, .08, .1, .08, 3.4, .08, R], ['box', BLACK, s * .85, .42, .9, .09, .75, .09, 0, 0, s * .4], ['box', BLACK, s * .85, .42, -.7, .09, .75, .09, 0, 0, s * .4],
      ['box', top, s * 1.35, 1.15, -.2, .8, .09, .45], ['cyl', 0x3f4a2e, s * 1.6, .98, -.2, .22, 1.2, .22, R], ['cyl', BLACK, s * 1.6, .98, .42, .16, .05, .16, R]);
    for (let i = 0; i < 7; i++) { const a = i * .9; hull.push(['cyl', STEEL, s * 1.6 + Math.cos(a) * .12, .98 + Math.sin(a) * .12, .45, .035, .04, .035, R]); }
  }
  const group = new THREE.Group(), rotor = new THREE.Group(), tail = new THREE.Group();
  const body = model(hull, 0, 0, 0, group);
  const blades: Part[] = [['cyl', STEEL, 0, 0, 0, .28, .16, .28]];
  for (let i = 0; i < 4; i++) { const a = i * R; blades.push(['box', 0x1d1f1b, Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5, 4.4, .04, .3, 0, -a, 0], ['box', 0xd9b23a, Math.cos(a) * 4.55, 0, Math.sin(a) * 4.55, .3, .045, .31, 0, -a, 0]); }
  model(blades, 0, 0, 0, rotor); rotor.position.set(0, 3.02, -.1);
  model([['cyl', STEEL, 0, 0, 0, .1, .14, .1, 0, 0, R], ['box', 0x1d1f1b, .05, 0, 0, .04, 1.7, .16], ['box', 0x1d1f1b, .05, 0, 0, .04, .16, 1.7]], 0, 0, 0, tail); tail.position.set(.22, 2.35, -5.2);
  // disque flou du rotor, feux de navigation
  const disc = new THREE.Mesh(new THREE.CircleGeometry(4.7, 40).rotateX(-R), new THREE.MeshBasicMaterial({ color: 0x9aa0a4, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }));
  disc.position.copy(rotor.position); disc.raycast = () => {};
  const lamps = ([[0xff3b30, -1.75, 1.15, -.2], [0x39d98a, 1.75, 1.15, -.2], [0xffffff, 0, 3.15, -5.3]] as const).map(([c, x, y, z]) => { const l = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, y, z); l.scale.setScalar(.09); l.raycast = () => {}; group.add(l); return l; });
  group.add(rotor, tail, disc);
  body.castShadow = false;
  return { group, spin(t: number) { rotor.rotation.y = t * 23; tail.rotation.x = t * 41; lamps.forEach((l, i) => l.visible = i < 2 || t % 1.2 < .12); } };
}

const flying = buildHeli(); scene.add(flying.group); flying.group.rotation.order = 'YXZ';
export const heli = flying.group;
// patrouille en orbite : le nez suit la trajectoire, l'appareil penche dans le virage
export function animateHeli(t: number) {
  const a = t * .12; flying.group.position.set(Math.cos(a) * 34, 18 + Math.sin(t * .6) * .7, Math.sin(a) * 34);
  flying.group.rotation.set(.09, -a, .14); flying.spin(t);
}
animateHeli(0);
