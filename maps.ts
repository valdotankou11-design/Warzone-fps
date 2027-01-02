// Cinq maps construites par code (rien à télécharger) : bâties au premier usage, puis réutilisées
import { Bulbs, SNOW, snowman, gift, firTree, lamppost, candyCane, stall, sleigh, chalet, backdrop, snowPile, barrier } from './xmas';
import { mesh, crateParts, containerParts, sandbagWall } from './crates';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, box, shape, G, collider, solids, boxes, baseMap, placed as shaped } from './world';
import { resetWorld } from './enemy';
import { SPAWNS, MEDKITS, PICKUPS } from './config';
import { WEAPON_SPOTS } from './weaponstock';
import { detailBuilding, ROLES, Role } from './details';
import { model, pickupTruck } from './vehicles';
import { lampMaterial } from './surface';
import { XMAS, NEWYEAR, mapOpen, lockText } from './season';
import { clockTower, djBooth, buffet, balloons, crowdFence, mortar, confetti, skyline } from './newyear';
import { createYearSign, signWidth } from './yearsign';
import { EVENT, eventYear, partyName } from './event';
import { KIND, Kind } from './matter';

const as = (k: Kind, c: number) => c + (KIND[k] + 1) * 2 ** 32;
export const MAP_NAMES = ['Base frontalière', 'Désert', 'Zone industrielle', 'Forêt', 'Veillée de Noël', partyName()];
// le panneau de l'année et ce qui l'entoure ; le nom de la soirée suit le calendrier
export let yearSign: ReturnType<typeof createYearSign> | undefined;
export const refreshNames = () => { MAP_NAMES[NEWYEAR] = partyName(); };
export { XMAS, NEWYEAR, mapOpen, lockText };
type Map3 = { g: THREE.Group; solids: THREE.Mesh[]; boxes: THREE.Box3[]; bg: any; fog: THREE.Fog };
// points de jeu à laisser libres : apparitions, soins, ramassages, zones, bases, ravitaillement
const KEEP = [...SPAWNS, ...MEDKITS, ...PICKUPS, ...WEAPON_SPOTS.slice(1, 6).flat(), ...[[-18, -12], [0, 2], [23, -9], [23, -15], [23, -3], [28, -9], [-18, -5], [-13, -10], [-23, -10], [5, -3], [-5, 7], [5, 7], [-5, -3], [-8, 34], [8, 34], [-4, -36], [12, -36], [0, 34], [4, -36], [-3, 30]].map(([x, z]) => ({ x, z }))];
let seed = 99; const r = (a: number, b: number) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
let g: THREE.Group, placed: number[][] = [];
const clear = (x: number, z: number, w: number, d: number, m = 2) => !KEEP.some(p => Math.abs(p.x - x) < w / 2 + m && Math.abs(p.z - z) < d / 2 + m);
// emplacement libre avec passage d'au moins 1,6 m, hors des deux axes centraux
function spot(w: number, d: number) {
  for (let i = 0; i < 40; i++) {
    const x = r(-36, 36), z = r(-36, 36);
    if (Math.abs(x) < w / 2 + 3 || Math.abs(z) < d / 2 + 2.5 || !clear(x, z, w, d)) continue;
    if (placed.some(([a, b, c, e]) => Math.abs(a - x) < (c + w) / 2 + 1.6 && Math.abs(b - z) < (e + d) / 2 + 1.6)) continue;
    placed.push([x, z, w, d]); return { x, z };
  }
  return null;
}
const solid = (x: number, z: number, w: number, h: number, d: number, c: number, y = 0) => box(x, z, w, h, d, c, y, true, g);
const deco = (x: number, z: number, w: number, h: number, d: number, c: number, y = 0) => box(x, z, w, h, d, c, y, false, g);
const put = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number) => shape(geo, c, x, y, z, w, h, d, g);
const block = (x: number, z: number, w: number, h: number, d: number, y = 0) => { const m = box(x, z, w, h, d, 0, y, true, g); m.userData.hidden = true; };
// bâtiment praticable : une porte de 3,6 m sur les faces avant et arrière, fenêtres, toit
function building(x: number, z: number, w: number, d: number, h: number, wall: number, roof: number, role: Role) {
  placed.push([x, z, w, d]);
  const part = (a: number, b: number, c: number, e: number) => { if (clear(a, b, c, e, .7)) solid(a, b, c, h, e, wall); };
  const s = (w - 3.6) / 2;
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) part(x + j * (1.8 + s / 2), z + k * d / 2, s, .5);
    part(x + k * w / 2, z, .5, d);
    for (const t of [-d / 4, d / 4]) { deco(x + k * (w / 2 + .28), z + t, .06, 1, 1.4, 0x25333f, 1.4); deco(x + k * (w / 2 + .3), z + t, .1, .1, 1.6, roof, 1.3); }
    deco(x, z + k * d / 2, 3.6, h - 2.7, .5, wall, 2.7);
  }
  // toit et groupe de toit : on s'y pose, et on ne les traverse plus en propulsion
  solid(x, z, w + .8, .4, d + .8, roof, h); solid(x + w / 4, z, 1.8, .8, 1.4, 0x6b7074, h + .4);
  detailBuilding(role, x, z, w, d, h, wall, roof, g, block);
}
// épave ou pick-up abandonné, avec collision
const wrecks = (n: number, paints: number[], wrecked: boolean) => many(n, 4.8, 4.8, (x, z, i) => { const turn = i % 2 ? Math.PI / 2 : 0; block(x, z, turn ? 4.5 : 2.2, 1.7, turn ? 2.2 : 4.5); model(pickupTruck(paints[i % paints.length], wrecked), x, z, turn, g); });
function ground(c: number, road: number, wall: number) {
  solid(0, 0, 80, 1, 80, c, -1);
  deco(0, 0, 8, .02, 80, road); deco(0, 0, 80, .015, 6, road);
  for (const s of [-40, 40]) { solid(0, s, 81, 2.4, 1, wall); solid(s, 0, 1, 2.4, 81, wall); }
  put(G.box, c, 0, -1.2, 0, 300, .2, 300);
  for (let i = 0; i < 90; i++) put(G.cyl, i % 2 ? road : wall, r(-37, 37), .003, r(-37, 37), r(.5, 1.8), .002 + i * .00004, r(.4, 1.4));
}
const ring = (n: number, d: number, f: (x: number, z: number, i: number) => void) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; f(Math.cos(a) * d, Math.sin(a) * d, i); } };
const many = (n: number, w: number, d: number, f: (x: number, z: number, i: number) => void) => { for (let i = 0; i < n; i++) { const p = spot(w, d); if (p) f(p.x, p.z, i); } };
const tufts = (n: number, c: number) => { for (let i = 0; i < n; i++) { const h = r(.25, .6); put(G.tuft, c, r(-39, 39), h / 2, r(-39, 39), .22, h, .22).rotation.y = i; } };
const sandbags = (x: number, z: number) => { block(x, z, 3.6, 1.1, .9); mesh(sandbagWall(3.6, 3), x, 0, z, g); };
const crates = (x: number, z: number) => { for (const [dx, y] of [[0, 0], [1.5, 0], [.7, 1]]) { block(x - .7 + dx, z, 1.4, 1, 1.2, y); mesh(crateParts(1.4, 1, 1.2, !y), x - .7 + dx, y, z, g); } };
const HOMES = [[-24, -23], [24, -25], [-25, 22], [23, 21]];

type Spec = { sky: number; fog: readonly number[]; make(parent: THREE.Group): void };
const BUILD: (Spec | null)[] = [null, {
  sky: 0xe9b77e, fog: [55, 180], make() {
    ground(0xc9a66b, 0xa8875a, 0xb08e5e);
    HOMES.forEach(([x, z], i) => building(x, z, 11, i % 2 ? 8 : 10, 3.6, 0xc8a878, 0x8a6a46, ROLES[i]));
    wrecks(3, [0xb08a58, 0x8a5a3c], true);
    many(12, 5, 4, (x, z) => { block(x, z, 4, 2.4, 3); for (let k = 0; k < 4; k++) put(G.rock, k % 2 ? 0xa9724a : 0xbc8657, x + r(-1.2, 1.2), r(.5, 1.3), z + r(-.6, .6), r(1, 1.8), r(.8, 1.6), r(.9, 1.4)).rotation.y = r(0, 6); });
    many(8, 4, 2, sandbags); many(6, 3, 2, crates);
    many(14, 1, 1, (x, z) => { block(x, z, .6, 2.4, .6); put(G.cyl, 0x5f7a45, x, 1.3, z, .28, 2.6, .28); for (const s of [-1, 1]) { put(G.cyl, 0x5f7a45, x + s * .5, 1.4 + s * .2, z, .16, .9, .16); deco(x + s * .25, z, .5, .25, .25, 0x5f7a45, 1 + s * .2); } });
    tufts(180, 0x9a8a4a);
    ring(16, 70, (x, z, i) => { const h = r(7, 18); const w = r(6, 12), d = r(6, 12); put(G.mesa, i % 2 ? 0xa9653f : 0xbb7a4d, x, h / 2 - 1, z, w, h, d).rotation.y = i; put(G.strata, i % 2 ? 0x7d452c : 0x8f5636, x, h / 2 - 1, z, w, h, d).rotation.y = i; });
  },
}, {
  sky: 0x9aa7b0, fog: [45, 160], make() {
    ground(0x8b8983, 0x57575a, 0x6c6f73);
    HOMES.forEach(([x, z], i) => building(x, z, 13, 10, 5, i % 2 ? 0x8c5a45 : 0x7d8790, 0x454c54, ROLES[(i + 2) % 4]));
    wrecks(3, [0xc9a227, 0x3a5f8a, 0x9aa0a4], false);
    many(10, 6.4, 3, (x, z, i) => { const c = [0x2f62a8, 0x9a4034, 0x3f7a55, 0xb0872f][i % 4]; block(x, z, 6, 2.6, 2.6); mesh(containerParts(6, 2.6, 2.6, c), x, 0, z, g); if (i % 3 === 0) { block(x + 1, z, 4, 2.4, 2.4, 2.6); mesh(containerParts(4, 2.4, 2.4, 0x9a4034), x + 1, 2.6, z, g); } });
    many(5, 3.6, 3.6, (x, z) => { block(x, z, 3, 3.6, 3); put(G.cyl, 0xc3c7c4, x, 1.8, z, 1.7, 3.6, 1.7); for (const y of [.8, 2.8]) put(G.cyl, 0x5d6468, x, y, z, 1.75, .15, 1.75); });
    many(6, 2, 2, (x, z) => { solid(x, z, 1.6, 1.3, 1.6, 0x4b6a72); solid(x, z, .9, .7, .9, 0xc9a227, 1.3); });
    for (const x of [-12, 12]) { for (let z = -30; z <= 30; z += 12) if (clear(x, z, .5, .5, 1)) solid(x, z, .4, 4.2, .4, 0x4b4f52); for (const [dx, c] of [[-.35, 0xb5642f], [.35, 0x8a9096]]) solid(x + dx, 0, .5, .5, 62, c, 4.2); }
    ring(14, 62, (x, z, i) => { const h = r(8, 24); if (i % 3) deco(x, z, r(8, 14), h / 2, r(8, 14), 0x6f767d, -1); else { put(G.cyl, 0x8a5a48, x, h / 2, z, 2, h + 6, 2); put(G.ball, 0xb9bdc0, x, h + 6, z, 3, 2, 3); } });
    for (const s of [-1, 1]) deco(s * 6, -55, 1, 28, 1, 0xc9a227); deco(4, -55, 34, 1, 1, 0xc9a227, 28);
  },
}, {
  sky: 0x9fc0b4, fog: [32, 135], make() {
    ground(0x5f7238, 0x7a6244, 0x5a4a32);
    HOMES.slice(1, 3).forEach(([x, z], i) => building(x, z, 9, 8, 3.2, 0x6d5138, 0x3f4a2e, i ? 'bunker' : 'comms'));
    wrecks(2, [0x4d5a3a, 0x6b4a32], true);
    const tree = (x: number, z: number, s: number) => { put(G.cyl, 0x4e3624, x, s * 1.6, z, .3, s * 3.2, .3); put(G.conifer, [0x274a2c, 0x30592f, 0x3d6a37][Math.abs(Math.round(x + z)) % 3], x, s * 3.9, z, 1.9 * s, 4.4 * s, 1.9 * s).rotation.y = x; };
    many(70, 1.2, 1.2, (x, z) => { block(x, z, .6, 3, .6); tree(x, z, r(.9, 1.5)); });
    many(10, 4.4, 1, (x, z) => { block(x, z, 4, .9, .8); put(G.cyl, 0x5b3d26, x, .45, z, .45, 4, .45).rotation.z = Math.PI / 2; });
    many(8, 3, 2.4, (x, z) => { block(x, z, 2.4, 1.5, 1.8); put(G.rock, 0x7d8076, x, .7, z, 1.5, 1, 1.2).rotation.y = r(0, 6); });
    many(5, 4, 2, sandbags); many(4, 3, 2, crates);
    for (let i = 0; i < 90; i++) put(G.ball, i % 2 ? 0x4a6b30 : 0x6b8238, r(-38, 38), .15, r(-38, 38), r(.3, .7), r(.2, .45), r(.3, .7));
    tufts(260, 0x7d9440);
    ring(70, 48, (x, z) => { const px = x + r(-3, 3), pz = z + r(-3, 3), s = r(1.6, 2.6), out = (41.5 + s * 1.4) / Math.max(Math.abs(px), Math.abs(pz)); tree(px * Math.max(1, out), pz * Math.max(1, out), s); });
    ring(14, 90, (x, z) => { put(G.peak, 0x4d6a5c, x, 8, z, 26, 22, 26).rotation.y = x; });
  },
}, {
  sky: 0x8fa6c8, fog: [40, 150], make() {
    const bulbs = new Bulbs();
    ground(0xe4ebf5, 0x9aa6b8, 0x8d857c);
    for (const s of [-40, 40]) { mesh([['box', SNOW, 0, 2.48, 0, 81, .2, 1.15]], 0, 0, s, g); mesh([['box', SNOW, 0, 2.47, 0, 1.15, .2, 81]], s, 0, 0, g); }
    HOMES.forEach(([x, z], i) => { const w = 11, d = i % 2 ? 8 : 10; building(x, z, w, d, 3.6, [0xa8553f, 0xd9ccb4, 0x8a9aa8, 0xb98d5a][i], 0x5c4638, ROLES[i]); chalet(x, z, w, d, 3.6, g, bulbs, i);
      // toit en pente : des marches invisibles plus basses que le pas du soldat, et la cheminée
      const half = d / 2 + .55; for (let k = 0; k < 6; k++) block(x, z, w + .9, 1.9 / 6 + .2, 2 * half * (1 - (k + .5) / 6), 3.8 + k * 1.9 / 6);
      block(x + w / 4, z - d / 5, .8, 1.8, .8, 4.6); });
    // le grand sapin, ses cadeaux, puis le marché et le traîneau : autant de couverts
    const tree = (x: number, z: number) => { block(x, z, 3.2, 5, 3.2); block(x, z, 1.8, 3.6, 1.8, 5); firTree(x, z, 2.1, g, bulbs); const p = [0, 1, 2, 3, 4, 5, 6].flatMap(k => gift(.45 + (k % 3) * .12, .32 + (k % 2) * .16, Math.cos(k * .9) * 2.3, 0, Math.sin(k * .9) * 2.3, k)); mesh(p, x, 0, z, g); };
    if (clear(12, 12, 4, 4, .5)) { placed.push([12, 12, 6, 6]); tree(12, 12); }
    let n = 0;
    many(4, 3.4, 1.8, (x, z, i) => { block(x, z, 3.1, 2.6, 1.5); stall(x, z, g, bulbs, i); });
    many(3, 3.2, 3.2, (x, z, i) => { block(x, z, i % 2 ? 2.9 : 1.6, 1.4, i % 2 ? 1.6 : 2.9); sleigh(x, z, i % 2 ? Math.PI / 2 : 0, g); });
    wrecks(3, [0x4d5a3a, 0x8a2f2a], true);
    many(9, 3.8, 1.2, (x, z) => { block(x, z, 3.6, 1.1, .9); barrier(x, z, g); });
    many(7, 3, 2, crates);
    many(10, 1.8, 1.8, (x, z) => { block(x, z, .9, 1.8, .9); snowman(x, z, Math.atan2(-x, -z) + r(-.4, .4), g, n++); });
    // piles de cadeaux géants qui servent d'abris
    many(6, 2.6, 2.6, (x, z, i) => { block(x, z, 2.2, 1.6, 2.2); mesh([...gift(1.2, 1, -.4, 0, -.3, i), ...gift(.9, .8, .6, 0, .5, i + 1), ...gift(.7, .6, -.3, 1.08, -.2, i + 2)], x, 0, z, g); });
    many(14, 1, 1, (x, z) => { block(x, z, .7, 3, .7); firTree(x, z, r(.75, 1.05), g); });
    for (const x of [-5.2, 5.2]) for (const z of [-30, -18, -7, 7, 18, 30]) if (clear(x, z, .4, .4, .4)) { block(x, z, .3, 3.6, .3); lamppost(x, z, g, bulbs); }
    for (const z of [-30, -18, -7, 7, 18, 30]) mesh(bulbs.string([-5.2, 3.5, z], [5.2, 3.5, z], .7), 0, 0, 0, g);
    for (let i = 0; i < 46; i++) { const x = r(-38, 38), z = r(-38, 38); if (clear(x, z, 1, 1, .5)) candy(x, z, i); }
    backdrop(g, bulbs, r);
    bulbs.build(g);
  },
}, {
  sky: 0x2a2f55, fog: [45, 165], make() {
    const bulbs = new Bulbs();
    ground(0x6a6672, 0x45434e, 0x524c5e);
    HOMES.forEach(([x, z], i) => {
      const w = 11, d = i % 2 ? 8 : 10; building(x, z, w, d, 3.6, [0x7a4a68, 0x4a5a86, 0x8a6a4a, 0x4a7a72][i], 0x34303f, ROLES[i]);
      // guirlandes au bord des toits
      for (const s of [-1, 1]) { mesh(bulbs.string([x - w / 2, 3.75, z + s * (d / 2 + .25)], [x + w / 2, 3.75, z + s * (d / 2 + .25)], .18, .4), 0, 0, 0, g); mesh(bulbs.string([x + s * (w / 2 + .25), 3.75, z - d / 2], [x + s * (w / 2 + .25), 3.75, z + d / 2], .18, .4), 0, 0, 0, g); }
    });
    // les pièces maîtresses : l'année illuminée (automatique) et l'horloge de minuit
    if (clear(12, 12, 9, 1.6, .5)) { placed.push([12, 12, 10, 2.4]); block(12, 12, signWidth() + .8, 3.6, 1.2);
      const w = signWidth(), velvet = as('fabric', EVENT.colors.plinth), gilt = as('metal', EVENT.colors.digit);
      mesh([['box', velvet, 0, .35, 0, w + 1.2, .7, 1.2], ['box', gilt, 0, .72, 0, w + 1.3, .06, 1.3], ['box', gilt, 0, .04, 0, w + 1.3, .08, 1.3]], 12, 0, 12, g);
      yearSign = createYearSign(12, 12, g, eventYear()); yearSign.root.userData.keep = true;
    }
    if (EVENT.decorations.clockTower && clear(-12, -11, 2.4, 2.4, .5)) { placed.push([-12, -11, 3, 3]); block(-12, -11, 2.2, 7, 2.2); clockTower(-12, -11, g, bulbs); }
    many(4, 3.6, 1.4, (x, z, i) => { block(x, z, 3.5, 1.6, .9); djBooth(x, z, g, bulbs, i); });
    many(8, 2.8, 1.3, (x, z, i) => { block(x, z, 2.7, 1.1, 1.15); buffet(x, z, g, i); });
    many(11, 3.8, 1.2, (x, z, i) => { block(x, z, 3.6, 1.1, .5); crowdFence(x, z, g, i); });
    wrecks(4, [0x2a3a66, 0x8a2f4a, 0x2a2c33, 0xb0a88a], false);
    many(7, 3, 2, crates);
    many(6, 2.6, 2.6, (x, z, i) => { block(x, z, 2.2, 1.6, 2.2); mesh([...gift(1.2, 1, -.4, 0, -.3, i + 1), ...gift(.9, .8, .6, 0, .5, i + 2), ...gift(.7, .6, -.3, 1.08, -.2, i + 3)], x, 0, z, g); });
    many(6, 1.3, .9, (x, z) => { block(x, z, 1.2, .9, .8); mortar(x, z, g); });
    if (EVENT.decorations.balloons) many(18, .8, .8, (x, z, i) => balloons(x, z, g, i));
    for (const x of [-5.2, 5.2]) for (const z of [-30, -18, -7, 7, 18, 30]) if (clear(x, z, .4, .4, .4)) { block(x, z, .3, 3.6, .3); lamppost(x, z, g, bulbs); }
    for (const z of [-30, -18, -7, 7, 18, 30]) mesh(bulbs.string([-5.2, 3.5, z], [5.2, 3.5, z], .8, .4), 0, 0, 0, g);
    if (EVENT.decorations.confetti) confetti(g, r);
    if (EVENT.decorations.skyline) skyline(g, bulbs, r);
    bulbs.build(g);
  },
}];
// sucres d'orge et congères : décor sans collision
function candy(x: number, z: number, i: number) { if (i % 4 === 0) candyCane(x, z, r(0, 6), g); else snowPile(x, z, r(.5, 1.3), g); }

// les soldats ont grandi : toutes les constructions et leurs collisions sont rehaussées d'autant
export const TALL = 1.1;
function raise(group: THREE.Group, list: THREE.Box3[]) {
  group.scale.y = TALL; group.updateMatrixWorld(true);
  for (const b of list) { b.min.y *= TALL; b.max.y *= TALL; }
}
const made: (Map3 | undefined)[] = [];
let current = 0;
export const maps = {
  choice: -1, // -1 : au hasard
  get current() { return current; },
  group(i: number) { return made[i]?.g; },
  // à appeler juste après bake() : mémorise la base d'origine
  init() { raise(baseMap, boxes); made[0] = { g: baseMap, solids: [...solids], boxes: [...boxes], bg: scene.background, fog: scene.fog as THREE.Fog }; },
  // une map de saison fermée ne peut être ni choisie ni tirée au sort
  pick() { if (this.choice >= 0 && mapOpen(this.choice)) return this.choice; this.choice = -1; let i; do i = Math.floor(Math.random() * MAP_NAMES.length); while (i === current || !mapOpen(i)); return i; },
  // décor supplémentaire (campagne), hors tirage au sort des maps
  register(spec: Spec) { return BUILD.push(spec) - 1; },
  use(i: number) {
    if (i === current || !made[0]) return;
    const old = made[current]!;
    old.solids.forEach(m => solids.splice(solids.indexOf(m), 1)); old.boxes.forEach(b => boxes.splice(boxes.indexOf(b), 1)); old.g.visible = false;
    let next = made[i];
    if (!next) {
      const spec = BUILD[i]!, s0 = solids.length, b0 = boxes.length; g = new THREE.Group(); scene.add(g); placed = []; seed = 99 + i; spec.make(g);
      const lots = new Map<THREE.Material, THREE.BufferGeometry[]>();
      for (const o of g.children as THREE.Mesh[]) {
        if (o.userData.keep || (o.geometry.attributes.color) || o.geometry.type === 'PlaneGeometry' || o.material === lampMaterial) continue;
        if (!o.userData.hidden) { const geo = shaped(o), m = o.material as THREE.Material; if (!lots.has(m)) lots.set(m, []); lots.get(m)!.push(geo); }
        o.visible = false;
      }
      for (const [m, list] of lots) { const mesh = new THREE.Mesh(mergeGeometries(list)!, m); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
      raise(g, boxes.slice(b0));
      next = made[i] = { g, solids: solids.splice(s0), boxes: boxes.splice(b0), bg: new THREE.Color(spec.sky), fog: new THREE.Fog(spec.sky, spec.fog[0], spec.fog[1]) };
    }
    solids.push(...next.solids); boxes.push(...next.boxes); next.g.visible = true; scene.background = next.bg; scene.fog = next.fog; current = i; resetWorld();
    // on arrive sur la place : l'année du moment est déjà en place, sans transition
    if (i === NEWYEAR) { yearSign?.set(eventYear(), false); refreshNames(); }
  },
};
