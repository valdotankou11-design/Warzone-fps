import { maps, MAP_NAMES, mapOpen, lockText } from './maps';
import { icon } from './icons';
import { toast } from './kit';
// Habillage de la map : sols, routes, façades, horizon, lumière. Aucun couvert ajouté dans la zone de combat.
// Tout passe par box()/shape() : bake() fusionne par couleur, donc très peu d'appels de dessin.
import * as THREE from 'three';
import { scene, box, shape, G, collider, baseMap } from './world';

let seed = 41; const r = (a: number, b: number) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
const lite = matchMedia('(pointer:coarse)').matches;
const flat = (x: number, z: number, w: number, d: number, c: number, top: number, turn = 0) => { box(x, z, w, top, d, c, 0, false).rotation.y = turn; };
const deco = (x: number, z: number, w: number, h: number, d: number, c: number, y = 0) => box(x, z, w, h, d, c, y, false);
const onRoad = (x: number, z: number) => Math.abs(x) < 5.5 || Math.abs(z) < 4.5;

// taches de terre et gravier
for (let i = 0; i < (lite ? 60 : 110); i++) {
  const x = r(-38, 38), z = r(-38, 38), s = r(.8, 3); if (onRoad(x, z) || onRoad(x + s, z + s) || onRoad(x - s, z - s)) continue;
  shape(G.cyl, [0xa38c5e, 0xbca878, 0x948562][i % 3], x, .003, z, s, .002 + i * .00006, s * r(.5, 1)).rotation.y = r(0, 6);
}
// routes : accotements, lignes de rive, traces de pneus, réparations
for (const s of [-1, 1]) {
  for (const side of [-1, 1]) {
    flat(s * 4.45, side * 21.5, .9, 37, 0x8c8168, .018); flat(side * 22.5, s * 3.4, 35, .8, 0x8c8168, .019);
    flat(s * 3.6, side * 21.5, .12, 37, 0xd9d6c8, .028); flat(side * 22.5, s * 2.65, 35, .1, 0xd9d6c8, .028);
  }
  flat(1.9 + s * .7, 0, .28, 78, 0x46443f, .024);
}
for (let i = 0; i < 34; i++) { const t = r(-37, 37); if (i % 2) flat(r(-3, 3), t, r(.4, 1.6), r(.3, 1.2), 0x4e4c48, .025, r(0, 3)); else flat(t, r(-2, 2), r(.6, 1.8), .07, 0x383632, .026, r(-.8, .8)); }
for (const s of [-1, 1]) for (let i = -2.8; i <= 2.8; i += 1) flat(i, s * 5.6, .5, 1.5, 0xd9d6c8, .029);
// herbes et cailloux au pied de l'enceinte
for (let i = 0; i < (lite ? 140 : 300); i++) {
  const t = r(-39, 39), e = (i % 2 ? 1 : -1) * r(38, 39.3), x = i % 4 < 2 ? t : e, z = i % 4 < 2 ? e : t; if (onRoad(x, z)) continue;
  if (i % 7) { const h = r(.3, .7); shape(G.tuft, [0x66803a, 0x83923f, 0x546f35][i % 3], x, h / 2, z, .24, h, .24).rotation.y = i; }
  else shape(G.rock, 0x827d70, x, .12, z, r(.2, .5), r(.15, .35), r(.2, .5));
}
// façades : fenêtres encadrées
const windowX = (x: number, y: number, z: number, out: number) => { deco(x, z, .08, 1.1, 1.5, 0x55584f, y); deco(x + out * .05, z, .06, .9, 1.3, 0x2b3d4c, y + .1); deco(x + out * .09, z, .03, .9, .07, 0x55584f, y + .1); deco(x + out * .08, z, .25, .1, 1.7, 0x9a968b, y - .08); };
// entrepôt : fenêtres hautes, descentes, climatiseurs de toit, antenne
for (const s of [-1, 1]) { for (const z of [-28, -25, -22]) windowX(24 + s * 8.34, 3.6, z, s); deco(24 + s * 8.4, -20.2, .18, 6, .18, 0x4b4f52); }
for (const x of [19, 27]) { collider(x, -26, 2, .95, 1.6, 6.5); deco(x, -26, 2, .8, 1.6, 0x8a9096, 6.5); deco(x, -26, 1.2, .15, 1, 0x333a40, 7.3); }
deco(30, -22, .1, 3.5, .1, 0x333a40, 6.5); for (const y of [8.6, 9.4]) deco(30, -22, 1.2, .06, .06, 0x333a40, y);
// casernes : toit à deux pans, cheminée, fenêtres, encadrement de porte
for (const z of [15, 29]) {
  for (const [w, y] of [[7, 3.8], [4.4, 4.15], [1.8, 4.5]]) deco(-25, z, 12, .35, w, 0x7a4234, y);
  deco(-28, z - 1.5, .7, 1.3, .7, 0x6b6660, 4.1); deco(-28, z - 1.5, .9, .15, .9, 0x3d3a36, 5.4);
  for (const dz of [-2.4, 2.4]) windowX(-30.74, 1.2, z + dz, -1);
  for (const dz of [-1.45, 1.45]) deco(-19.24, z + dz, .12, 2.45, .14, 0x55482f);
  deco(-18.9, z, .8, .1, 3.2, 0x56633a, 2.5);
}
// hangar : contreforts et évents
for (const s of [-1, 1]) for (const z of [-29, -23, -17]) { deco(-24 + s * 7.4, z, .3, 4.1, .5, 0x4d5850); deco(-24 + s * 7.34, z + 2, .1, .5, 1, 0x333c36, 3); }
// projecteurs d'angle (avec collision) et lampes allumées
const lamp = new THREE.MeshBasicMaterial({ color: 0xfff1bd });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const x = sx * 38.4, z = sz * 38.4; box(x, z, .3, 9, .3, 0x4b4f52, 0, false); collider(x, z, .4, 3, .4);
  deco(x, z, 1.4, .5, .5, 0x333a40, 9);
  for (const d of [-.4, .4]) { const m = new THREE.Mesh(G.box, lamp); m.position.set(x + d - sx * .05, 9.25, z - sz * .28); m.scale.set(.4, .3, .08); baseMap.add(m); }
}
// horizon : château d'eau, radôme, pylônes électriques et câbles
for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) deco(48 + a, -26 + b, .4, 13, .4, 0x5d6468);
shape(G.cyl, 0x8d9a86, 48, 15, -26, 4, 4.5, 4); shape(G.cone, 0x6d7a68, 48, 18.2, -26, 4.3, 2, 4.3);
deco(-52, 22, 5, 9, 5, 0x8f8d86); shape(G.ball, 0xdfe3df, -52, 12, 22, 4.2, 4.2, 4.2);
for (let z = -45; z <= 45; z += 30) {
  for (const s of [-.9, .9]) deco(-48 + s, z, .25, 14, .25, 0x555c60);
  for (const y of [11, 13.6]) { deco(-48, z, 4.4, .2, .2, 0x555c60, y); if (z < 45) for (const s of [-2, 2]) deco(-48 + s, z + 15, .05, .05, 30, 0x2c2f31, y); }
}
// lisière au-delà de l'enceinte
for (let i = 0; i < (lite ? 50 : 90); i++) {
  const a = r(0, 6.283), d = r(47, 56), s = r(1.2, 2.6); let x = Math.cos(a) * d, z = Math.sin(a) * d;
  const out = (41.5 + s * 1.3) / Math.max(Math.abs(x), Math.abs(z)); if (out > 1) { x *= out; z *= out; }
  shape(G.conifer, [0x2c5232, 0x3a6538, 0x4d7240][i % 3], x, s * 2.7, z, s * 1.35, s * 4.3, s * 1.35).rotation.y = i;
  shape(G.cyl, 0x4e3624, x, s * 1.2, z, s * .15, s * 2.4, s * .15);
}
// lumière de fin d'après-midi, ombres allégées sur mobile
scene.fog = new THREE.Fog(0xc9d3d6, 50, 185);
for (const o of scene.children) {
  if (o instanceof THREE.HemisphereLight) o.intensity = .85;
  if (o instanceof THREE.DirectionalLight) { o.color.set(0xffd49a); o.intensity = 2.5; o.position.set(30, 30, 16); if (lite) o.shadow.mapSize.set(1024, 1024); }
}

// aperçus des 4 maps : de vraies images rendues par le jeu ; toucher une carte la choisit pour les modes
const ABOUT = ['Hangar, entrepôt, carrefour', 'Dunes, rochers, cactus', 'Conteneurs, cuves, usines', 'Forêt dense et troncs', 'Village enneigé, sapin, marché', 'Place en fête, année géante, feux d’artifice'];
export const previews: string[] = []; // vues réelles des maps, pour le chargement et la préparation
export function mapPreview(renderer: THREE.WebGLRenderer) {
  const cam = new THREE.PerspectiveCamera(48, renderer.domElement.width / renderer.domElement.height, .1, 300);
  cam.position.set(38, 30, 46); cam.lookAt(0, 0, -6);
  const grid = Object.assign(document.createElement('div'), { id: 'mapgrid' }), back = maps.current;
  MAP_NAMES.forEach((name, i) => {
    maps.use(i); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
    previews[i] = renderer.domElement.toDataURL('image/jpeg', .7);
    const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<img alt="Vue aérienne : ${name}" src="${previews[i]}"><b>${name}</b><small>${ABOUT[i]}</small>` });
    if (!mapOpen(i)) { b.classList.add('locked'); b.setAttribute('aria-disabled', 'true'); b.querySelector('small')!.textContent = lockText(i); b.insertAdjacentHTML('beforeend', `<span class="lock">${icon('lock')}</span>`); }
    b.onclick = () => { if (!mapOpen(i)) return toast(`${name} — ${lockText(i)}`, 'info'); maps.choice = maps.choice === i ? -1 : i; [...grid.children].forEach((c, j) => c.classList.toggle('sel', j === maps.choice)); };
    grid.append(b);
  });
  maps.use(back); renderer.shadowMap.needsUpdate = true;
  const toggle = Object.assign(document.createElement('button'), { id: 'maptoggle', type: 'button' });
  const show = (on: boolean) => { grid.hidden = !on; toggle.textContent = `Maps ${on ? '▴' : '▾'}`; toggle.setAttribute('aria-expanded', `${on}`); };
  toggle.onclick = () => show(!!grid.hidden); show(false);
  document.getElementById('modes')?.before(toggle, grid);
}
