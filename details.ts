// Détails d'architecture et intérieurs : chaque bâtiment se reconnaît à sa fonction.
// Décor fixe en pièces fusionnées ; seuls les meubles ont une collision, et ils sont adossés aux murs.
import * as THREE from 'three';
import { scene, box, G } from './world';
import type { Part } from './parts';
import { model } from './vehicles';
import { lampMaterial } from './surface';

const R = Math.PI / 2;
const METAL = 0x8a9096, DARK = 0x2b2e30, WOOD = 0x6d5138, OLIVE = 0x56633a, CLOTH = 0x6f7458, WHITE = 0xd8d8d0, RED = 0xb3231f, AMBER = 0xc9a227;

// panneau lisible, texte blanc sur fond de couleur
export function sign(text: string, x: number, y: number, z: number, turn: number, bg: string, width: number, parent: THREE.Object3D) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d')!;
  k.fillStyle = bg; k.fillRect(0, 0, 512, 96); k.strokeStyle = '#e8e4d2'; k.lineWidth = 6; k.strokeRect(7, 7, 498, 82);
  k.fillStyle = '#f2efe2'; k.font = '900 52px "Saira Condensed",Impact,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 256, 51, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 96 / 512), new THREE.MeshLambertMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = turn; m.raycast = () => {}; parent.add(m);
}
// lampe murale : capot et ampoule allumée le soir
export function lamp(x: number, y: number, z: number, parent: THREE.Object3D) {
  const bulb = new THREE.Mesh(G.box, lampMaterial); bulb.position.set(x, y, z); bulb.scale.set(.34, .14, .22); bulb.raycast = () => {}; parent.add(bulb);
  const hood = new THREE.Mesh(G.box, hoodMaterial); hood.position.set(x, y + .12, z); hood.scale.set(.46, .08, .34); hood.raycast = () => {}; parent.add(hood);
}
const hoodMaterial = new THREE.MeshLambertMaterial({ color: 0x2b2e30 });

// ───── éléments techniques réutilisables (repère du monde) ─────
// coffret électrique avec gaines qui montent
export const electrics = (x: number, z: number, face: 'x' | 'z', out: number): Part[] => {
  const d = (a: number, b: number): [number, number] => face === 'x' ? [x + a * out, z + b] : [x + b, z + a * out], size = (t: number, w: number): [number, number] => face === 'x' ? [t, w] : [w, t];
  const p: Part[] = [], add = (c: number, a: number, b: number, y: number, t: number, w: number, h: number) => { const [px, pz] = d(a, b), [sx, sz] = size(t, w); p.push(['box', c, px, y, pz, sx, h, sz]); };
  add(METAL, .12, 0, 1.3, .2, .7, .9); add(DARK, .235, 0, 1.3, .02, .6, .8); add(AMBER, .25, 0, 1.55, .02, .24, .2); add(DARK, .06, -.2, 2.4, .08, .07, 1.4); add(DARK, .06, .2, 2.6, .08, .07, 1.8); add(DARK, .06, .5, 1.75, .08, .7, .07);
  return p;
};
// groupe de climatisation de toit avec grille et ventilateur
export const roofUnit = (x: number, y: number, z: number): Part[] => [['box', METAL, x, y + .35, z, 1.7, .7, 1.2], ['box', DARK, x, y + .72, z, 1.3, .06, .9], ['cyl', DARK, x - .35, y + .78, z, .33, .06, .33], ['cyl', METAL, x - .35, y + .82, z, .07, .06, .07],
  ['box', DARK, x + .87, y + .35, z, .05, .5, .9], ['box', METAL, x + .2, y + .2, z - 1.1, .35, .35, 1.1], ['box', METAL, x + .2, y + .08, z - 1.7, .5, .16, .2]];
// antenne fouet et parabole
export const aerial = (x: number, y: number, z: number, h = 2.6): Part[] => [['cyl', DARK, x, y + h / 2, z, .035, h, .035], ['box', DARK, x, y + h * .7, z, .9, .03, .03], ['box', DARK, x, y + h * .9, z, .6, .03, .03], ['ball', RED, x, y + h, z, .08, .08, .08]];
export const dish = (x: number, y: number, z: number, turn = 0): Part[] => [['cyl', METAL, x, y + .35, z, .08, .7, .08], ['cyl', WHITE, x, y + .85, z, .85, .12, .85, 1.05, turn], ['cyl', DARK, x + Math.sin(turn) * .45, y + 1.1, z + Math.cos(turn) * .45, .04, .8, .04, 1.05, turn]];
// conduite le long d'un mur, avec colliers
export const pipe = (x: number, z: number, h: number, c = METAL): Part[] => { const p: Part[] = [['cyl', c, x, h / 2, z, .09, h, .09]]; for (let y = .5; y < h; y += 1.3) p.push(['cyl', DARK, x, y, z, .12, .08, .12]); return p; };
// impacts et fissures
export const damage = (x: number, y: number, z: number, face: 'x' | 'z', seed: number): Part[] => {
  const p: Part[] = [];
  for (let i = 0; i < 7; i++) { const a = (seed + i * 2.3) % 6.28, d = .1 + (i * .17) % .7, u = Math.cos(a) * d, v = Math.sin(a) * d * .7; p.push(face === 'x' ? ['ball', 0x3a3730, x, y + v, z + u, .03, .06, .06] : ['ball', 0x3a3730, x + u, y + v, z, .06, .06, .03]); }
  for (let i = 0; i < 4; i++) p.push(face === 'x' ? ['box', 0x45423a, x, y - .3 - i * .17, z + .2 + (i % 2) * .09, .03, .2, .035, .5 - i % 2, 0, 0] : ['box', 0x45423a, x + .2 + (i % 2) * .09, y - .3 - i * .17, z, .035, .2, .03, 0, 0, .5 - i % 2]);
  return p;
};
// ───── mobilier ─────
const bunk = (x: number, z: number): Part[] => {
  const p: Part[] = [];
  for (const y of [.42, 1.42]) p.push(['box', DARK, x, y, z, 2, .1, .8], ['box', CLOTH, x + .08, y + .13, z, 1.8, .18, .74], ['box', WHITE, x - .7, y + .27, z, .4, .12, .6], ['box', 0x4a5236, x + .35, y + .25, z, 1.1, .08, .77]);
  for (const a of [-.98, .98]) for (const b of [-.38, .38]) p.push(['box', DARK, x + a, .85, z + b, .07, 1.7, .07]);
  return p;
};
const table = (x: number, z: number): Part[] => { const p: Part[] = [['box', WOOD, x, .76, z, 1.3, .08, .8], ['box', 0xd9cba3, x - .15, .81, z, .6, .01, .45], ['cyl', OLIVE, x + .35, .87, z + .15, .06, .13, .06], ['box', DARK, x + .4, .84, z - .2, .22, .08, .16]]; for (const a of [-.55, .55]) for (const b of [-.3, .3]) p.push(['box', DARK, x + a, .37, z + b, .07, .74, .07]); return p; };
const chair = (x: number, z: number, back: number): Part[] => { const p: Part[] = [['box', OLIVE, x, .45, z, .45, .07, .45], ['box', OLIVE, x, .75, z + back * .2, .45, .5, .06]]; for (const a of [-.18, .18]) for (const b of [-.18, .18]) p.push(['box', DARK, x + a, .22, z + b, .05, .44, .05]); return p; };
const lockers = (x: number, z: number, face: number): Part[] => { const p: Part[] = []; for (let i = -1; i <= 1; i++) p.push(['box', OLIVE, x, 1, z + i * .62, .55, 2, .6], ['box', DARK, x + face * .28, 1, z + i * .62 + .24, .02, .25, .05], ['box', DARK, x + face * .28, 1.65, z + i * .62, .02, .06, .34], ['box', DARK, x + face * .28, 1.54, z + i * .62, .02, .06, .34]); return p; };
// rayonnage chargé de caisses (profondeur selon z)
const rack = (x: number, z: number): Part[] => {
  const p: Part[] = [];
  for (const a of [-1.5, 0, 1.5]) for (const b of [-.35, .35]) p.push(['box', METAL, x + a, 1.4, z + b, .08, 2.8, .08]);
  for (const y of [.2, 1.15, 2.1]) p.push(['box', METAL, x, y, z, 3.1, .07, .8]);
  [[-1, .2, OLIVE], [-.1, .2, WOOD], [.9, .2, OLIVE], [-.8, 1.15, WOOD], [.7, 1.15, OLIVE], [-1.05, 2.1, OLIVE], [.2, 2.1, WOOD]].forEach(([a, y, c], i) => p.push(['box', c, x + a, y + .3, z, .7 + (i % 3) * .08, .52, .62], ['box', DARK, x + a, y + .34, z + .32, .3, .14, .01]));
  return p;
};
const bench = (x: number, z: number, face: number): Part[] => [['box', WOOD, x, .9, z, .7, .1, 2.2], ['box', DARK, x, .45, z - 1, .6, .9, .08], ['box', DARK, x, .45, z + 1, .6, .9, .08], ['box', METAL, x, .3, z, .55, .06, 1.9],
  ['box', DARK, x - face * .34, 1.7, z, .04, 1, 2.2], ['box', RED, x, 1.08, z - .7, .35, .25, .5], ['box', METAL, x, 1, z, .1, .1, .7, 0, .3], ['cyl', AMBER, x, 1.1, z + .6, .1, .3, .1], ['box', DARK, x - face * .3, 1.75, z - .5, .03, .5, .06, .4], ['box', METAL, x - face * .3, 1.75, z + .2, .03, .6, .05], ['box', DARK, x - face * .3, 1.95, z + .7, .03, .1, .4]];
// console radio avec écrans
export const console3 = (x: number, z: number, face: number): Part[] => {
  const p: Part[] = [['box', DARK, x, .45, z, .7, .9, 1.9], ['box', 0x41464a, x + face * .1, .93, z, .6, .08, 1.9]];
  for (let i = -1; i <= 1; i++) p.push(['box', DARK, x - face * .15, 1.3, z + i * .6, .1, .5, .52], ['box', i ? 0x1f6a5a : 0x3a7ba0, x - face * .09, 1.3, z + i * .6, .02, .4, .44], ['box', i ? 0x39d98a : AMBER, x + face * .25, .99, z + i * .6 + .1, .08, .03, .08]);
  return p;
};
// collision seule : le meuble visible est le modèle détaillé
const furniture = (x: number, z: number, w: number, h: number, d: number) => { box(x, z, w, h, d, 0).visible = false; };

// ───── Base frontalière ─────
export function detailBase(parent: THREE.Object3D) {
  const parts: Part[] = [];
  // casernes : lits superposés, table, casiers ; climatiseur, coffret et antenne dehors
  [15, 29].forEach((z, n) => {
    for (const s of [-1, 1]) { parts.push(...bunk(-28.9, z + s * 3.4), ...bunk(-22.6, z + s * 3.4)); furniture(-28.9, z + s * 3.4, 2, 1.7, .8); furniture(-22.6, z + s * 3.4, 2, 1.7, .8); }
    parts.push(...lockers(-30, z, 1), ...table(-28.4, z), ...chair(-28.4, z - .75, -1), ...chair(-28.4, z + .75, 1)); furniture(-30, z, .55, 2, 1.9); furniture(-28.4, z, 1.3, .8, .8);
    parts.push(...electrics(-19.3, z - 3.2, 'x', 1), ...pipe(-19.25, z + 3.9, 3.8), ['box', METAL, -19.05, 2.85, z + 2.6, .5, .55, 1], ['box', DARK, -18.79, 2.85, z + 2.6, .02, .4, .8], ...aerial(-30, 4.6, z + 2.5, 2), ...damage(-19.27, 1.6, z + 2.6, 'x', n));
    parts.push(['box', 0x6e6a5c, -24.9, .02, z, 10.8, .05, 7.6]); lamp(-22.5, 3.22, z, parent); lamp(-27.5, 3.22, z, parent);
    lamp(-19.05, 2.62, z, parent); sign(`CASERNE ${n + 1}`, -19.27, 1.95, z - 2.7, R, '#3d463f', 1.7, parent);
  });
  // hangar (atelier) : établis, rayonnage, fûts, tubes d'éclairage, conduits
  parts.push(...bench(-30.3, -20, -1), ...bench(-17.7, -26, 1), ...rack(-20.6, -29.1), ...rack(-27.6, -29.1));
  furniture(-30.3, -20, .7, 1, 2.2); furniture(-17.7, -26, .7, 1, 2.2); furniture(-20.6, -29.1, 3.1, 2.8, .8); furniture(-27.6, -29.1, 3.1, 2.8, .8);
  for (const z of [-27, -23, -19]) { lamp(-24, 6.9, z, parent); parts.push(['cyl', DARK, -24, 7.2, z, .02, .5, .02]); }
  parts.push(...pipe(-31.4, -17, 4), ...pipe(-16.6, -17, 4), ...electrics(-16.68, -20, 'x', 1), ['cyl', METAL, -31.5, 3.6, -23, .14, 13, .14, R], ...damage(-16.65, 1.7, -27, 'x', 2.5));
  sign('ATELIER MÉCANIQUE', -24, 3.55, -29.66, 0, '#3d463f', 4.4, parent);
  // entrepôt (logistique) : rayonnages sur le quai, porte sectionnelle relevée, bornes
  for (const x of [18.4, 29.6]) { parts.push(...rack(x, -29)); furniture(x, -29, 3.1, 2.8, .8); }
  parts.push(['cyl', METAL, 24, 3.95, -19.55, .28, 6.2, .28, 0, 0, R], ...electrics(32.34, -23, 'x', 1), ...pipe(15.65, -20.6, 6), ...damage(32.33, 2.2, -27.5, 'x', 4), ...damage(19, 2.4, -19.68, 'z', 1.2));
  for (const x of [-3.3, 3.3]) parts.push(['box', AMBER, 24 + x, .55, -19.4, .25, 1.1, .25], ['box', DARK, 24 + x, .75, -19.4, .27, .18, .27]);
  lamp(20.6, 4.4, -19.55, parent); lamp(27.4, 4.4, -19.55, parent); sign('DÉPÔT LOGISTIQUE', 24, 3.35, -19.66, 0, '#7a3b2e', 3.6, parent);
  // poste de commandement : mât, parabole, drapeau, carte d'état-major
  parts.push(...aerial(7.4, 3.05, 26, 3.4), ...dish(5.7, 3.05, 25.8, -2.2), ...electrics(7.82, 25.4, 'x', 1), ['cyl', METAL, 8.6, 2.6, 26.6, .05, 5.2, .05], ['box', 0x2f62a8, 9.2, 4.75, 26.6, 1.15, .7, .03], ['box', WHITE, 9.2, 4.75, 26.62, .3, .3, .02],
    ['box', WOOD, 6.5, 1.55, 26.35, 1.7, 1, .06], ['box', 0xd9cba3, 6.5, 1.55, 26.39, 1.5, .84, .02], ['box', RED, 6.15, 1.7, 26.41, .14, .1, .01], ['box', 0x2f62a8, 6.9, 1.4, 26.41, .14, .1, .01], ['box', DARK, 6.5, 1.55, 26.41, .02, .6, .01, 0, 0, 1]);
  lamp(5.05, 2.45, 25, parent); sign('POSTE DE COMMANDEMENT', 6.5, 2.45, 23.66, Math.PI, '#2c3a52', 2.5, parent);
  // tours de guet : projecteur, échelle, filet
  for (const [x, z] of [[-35, -6], [35, 6], [13, 33]]) {
    for (let y = .3; y < 7; y += .35) parts.push(['box', WOOD, x, y, z - 1.85, .6, .05, .06]);
    for (const s of [-.33, .33]) parts.push(['box', DARK, x + s, 3.5, z - 1.85, .06, 7, .06]);
    parts.push(['box', DARK, x - Math.sign(x) * 1.7, 8.5, z, .4, .4, .5], ['box', CLOTH, x, 9.3, z + 2.4, 5, .7, .04, .25]); lamp(x - Math.sign(x) * 1.95, 8.5, z, parent);
  }
  // câbles tendus entre les bâtiments
  const cable = (a: [number, number, number], b: [number, number, number]) => {
    for (let i = 0; i < 8; i++) {
      const at = (t: number) => new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * .5, 0)), p = at(i / 8), q = at((i + 1) / 8), d = q.clone().sub(p), len = d.length();
      parts.push(['box', 0x1a1b1c, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, .035, .035, len + .02, -Math.asin(d.y / len), Math.atan2(d.x, d.z), 0]);
    }
  };
  cable([-19.5, 4.2, 19], [-19.5, 4.2, 25]); cable([-30, 6.6, 15], [-35, 9.5, -6]); cable([7.4, 5.6, 26], [13, 9.6, 33]); cable([32, 6.4, -20], [35, 9.5, 6]);
  model(parts, 0, 0, 0, parent);
}

// ───── bâtiments des autres maps : même gabarit praticable, quatre fonctions distinctes ─────
export type Role = 'command' | 'comms' | 'depot' | 'bunker';
export const ROLES: Role[] = ['command', 'comms', 'depot', 'bunker'];
export function detailBuilding(role: Role, x: number, z: number, w: number, d: number, h: number, wall: number, roof: number, parent: THREE.Object3D, block: (x: number, z: number, w: number, h: number, d: number, y?: number) => void) {
  const parts: Part[] = [], top = h + .4;
  for (const k of [-1, 1]) {
    parts.push(...damage(x + k * (w / 2 + .27), 1.6, z + k * 1.2, 'x', x + k), ['box', DARK, x, 2.62, z + k * (d / 2 + .27), 4, .16, .06]);
    for (const j of [-1, 1]) parts.push(['box', DARK, x + j * 1.9, 1.3, z + k * (d / 2 + .27), .16, 2.6, .06], ['box', roof, x + j * w / 2, h / 2, z + k * d / 2, .7, h, .7]);
  }
  parts.push(...electrics(x + w / 2 + .26, z - d / 4 - 1.4, 'x', 1), ...pipe(x - w / 2 - .35, z + d / 2 - .8, h));
  lamp(x - 2.5, 2.4, z + d / 2 + .45, parent); lamp(x + 2.5, 2.4, z - d / 2 - .45, parent);
  const name = { command: 'POSTE DE COMMANDEMENT', comms: 'TRANSMISSIONS', depot: 'DÉPÔT', bunker: 'ABRI BLINDÉ' }[role], bg = { command: '#2c3a52', comms: '#1f4a4a', depot: '#7a3b2e', bunker: '#3d463f' }[role];
  sign(name, x, h - .42, z + d / 2 + .3, 0, bg, 3.4, parent); sign(name, x, h - .42, z - d / 2 - .3, Math.PI, bg, 3.4, parent);
  // intérieur : contre les murs latéraux, hors de l'axe des deux portes
  const left = x - w / 2 + .65, right = x + w / 2 - .65;
  if (role === 'command') {
    for (const k of [-1, 1]) block(x, z + k * d / 2, w, .5, .4, h + .4);
    for (let i = 0; i < 10; i++) parts.push(['box', wall, x - w / 2 + .2 + i * (w - .4) / 9, top + .25, z + d / 2, .6, .5, .4], ['box', wall, x - w / 2 + .2 + i * (w - .4) / 9, top + .25, z - d / 2, .6, .5, .4]);
    parts.push(...aerial(x - w / 3, top, z, 4), ['cyl', METAL, x + w / 3, top + 1.8, z, .05, 3.6, .05], ['box', 0x2f62a8, x + w / 3 + .6, top + 3.2, z, 1.15, .7, .03], ...table(left + .4, z), ...chair(left + .4, z + .75, 1), ...console3(right, z, -1));
    block(left + .4, z, 1.3, .8, .8); block(right, z, .7, 1.6, 1.9);
  } else if (role === 'comms') {
    parts.push(...dish(x - w / 3, top, z - 1, .7), ...dish(x + w / 3, top, z + 1, -2.4), ...aerial(x, top, z + d / 3, 5), ...aerial(x + w / 4, top, z - d / 3, 3), ...console3(left, z, 1), ...console3(right, z, -1), ...chair(left + .9, z, -1));
    block(left, z, .7, 1.6, 1.9); block(right, z, .7, 1.6, 1.9);
  } else if (role === 'depot') {
    for (let y = .3; y < 2.6; y += .26) parts.push(['box', METAL, x, 2.72 + y * .12, z + d / 2 + .33 + y * .01, 3.4, .05, .05]);
    block(x - w / 4, z, 1.7, .8, 1.2, h + .4); parts.push(...roofUnit(x - w / 4, top - .2, z), ...lockers(left, z, 1), ['box', OLIVE, right, .5, z - .8, 1, 1, 1.1], ['box', WOOD, right, .4, z + .5, .9, .8, .9], ['box', OLIVE, right, 1.3, z - .8, .8, .6, .8]);
    block(left, z, .55, 2, 1.9); block(right, z - .15, 1, 1.6, 2.3);
  } else {
    for (const k of [-1, 1]) {
      parts.push(['box', 0x7a776d, x + k * (w / 2 + .75), .75, z, .7, 2, d - 1, 0, 0, k * .45]); block(x + k * (w / 2 + .75), z, .9, 1.7, d - 1);
      for (const t of [-d / 4, d / 4]) parts.push(['box', 0x1b1c1a, x + k * (w / 2 + .34), 1.75, z + t, .1, .22, 1.5]);
    }
    block(x, z, w - .5, .4, d - .5, h + .35);
    parts.push(['box', 0x7a776d, x, top + .15, z, w - .5, .4, d - .5], ['cyl', DARK, x - w / 4, top + .75, z, .28, .8, .28], ['cyl', METAL, x - w / 4, top + 1.2, z, .4, .12, .4]);
    for (let i = 0; i < 9; i++) parts.push(['bag', i % 2 ? 0xa8915f : 0xbda474, x - w / 2 + 1 + i * (w - 2) / 8, top + .5, z + d / 2 - .5, .45, .2, .3]);
    parts.push(...bunk(left + .1, z), ['box', OLIVE, right, .45, z, .8, .9, 1.8], ['box', RED, right, .93, z + .5, .5, .06, .3]);
    block(left + .1, z, .8, 1.7, 2); block(right, z, .8, .9, 1.8);
  }
  model(parts, 0, 0, 0, parent);
}
