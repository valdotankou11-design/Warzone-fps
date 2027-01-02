// Illustrations des modes, des opérations, de la campagne et de l'entraînement :
// de vraies scènes 3D rendues par le jeu avec ses soldats, une composition par sujet.
import * as THREE from 'three';
import { buildSoldier } from './soldier';
import { box, shape, G } from './world';
import { lit } from './matter';

const BLUE = 0x2f8cff, RED = 0xff3b30, W = 640, H = 340;
type Pose = 'aim' | 'run' | 'guard' | 'kneel' | 'stand';
type Man = [x: number, z: number, yaw: number, team: number, pose: Pose, y?: number];
type Art = { sky: [number, number]; ground: number; cam: [number, number, number]; look: [number, number, number]; fov?: number; fog?: number; men: Man[]; props?: (g: THREE.Group) => void };

// tirage stable : la même illustration à chaque lancement
let seed = 1;
const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); };

// matériaux propres aux illustrations (fumée, halos, lettres), libérés après le rendu
let spent: { dispose(): void }[] = [];
function sprite(g: THREE.Group, draw: (k: CanvasRenderingContext2D) => void, x: number, y: number, z: number, size: number, opacity = 1, glow = false) {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); draw(c.getContext('2d')!);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map, opacity, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !glow });
  const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.setScalar(size); g.add(s); spent.push(map, m);
}
const puff = (rgb: string) => (k: CanvasRenderingContext2D) => { const r = k.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.6, `rgba(${rgb},.45)`); r.addColorStop(1, `rgba(${rgb},0)`); k.fillStyle = r; k.fillRect(0, 0, 128, 128); };
const smoke = (g: THREE.Group, x: number, z: number, n = 7, dark = '40,40,42') => { for (let i = 0; i < n; i++) sprite(g, puff(dark), x + rnd(.5, -.5) + i * .22, .5 + i * .62, z, 1.1 + i * .34, .85 - i * .08); };
const fire = (g: THREE.Group, x: number, y: number, z: number, s = 1) => {
  sprite(g, puff('255,140,50'), x, y, z, 1.3 * s, .9, true); sprite(g, puff('255,215,120'), x, y - .1 * s, z, .6 * s, 1, true);
  const l = new THREE.PointLight(0xff8a30, 9 * s, 7); l.position.set(x, y + .3, z + .4); g.add(l);
};
// lettre de zone : disque et caractère dessinés en vectoriel, toujours lisibles
const badge = (g: THREE.Group, letter: string, color: string, x: number, y: number, z: number, size = .8) => sprite(g, k => {
  k.fillStyle = '#111613'; k.beginPath(); k.arc(64, 64, 58, 0, Math.PI * 2); k.fill(); k.lineWidth = 10; k.strokeStyle = color; k.stroke();
  k.fillStyle = '#e8e6da'; k.font = '800 76px "Saira Condensed",Impact,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(letter, 64, 70);
}, x, y, z, size);

const flag = (g: THREE.Group, x: number, z: number, color: number, h = 3) => { shape(G.cyl, 0x8a9096, x, h / 2, z, .035, h, .035, g); box(x + .42, z, .8, .5, .03, color, h - .55, false, g); };
const sacks = (g: THREE.Group, x: number, z: number, n: number, rows = 2) => { for (let i = 0; i < n; i++) for (let y = 0; y < rows; y++) shape(G.ball, y % 2 ? 0x9a8a63 : 0x867752, x + (i - (n - 1) / 2) * .5 + (y % 2) * .22, .13 + y * .2, z, .3, .13, .2, g); };
const crate = (g: THREE.Group, x: number, z: number, s: number) => { box(x, z, s, s, s, 0x6a5a3a, 0, false, g); box(x, z, s + .03, .07, s + .03, 0x3c3322, s * .5, false, g); };
const rubble = (g: THREE.Group, x: number, z: number, n: number, spread: number) => {
  for (let i = 0; i < n; i++) { const s = rnd(.38, .08), m = box(x + rnd(spread, -spread), z + rnd(spread * .6, -spread * .6), s * 1.4, s * .7, s, [0x6d675d, 0x57524a, 0x7b6f60][i % 3], 0, false, g); m.rotation.set(rnd(.5, -.5), rnd(3), rnd(.5, -.5)); }
};
// immeuble éventré : murs, fenêtres en creux (quelques-unes éclairées), sommet arraché
function ruin(g: THREE.Group, x: number, z: number, w: number, h: number, color = 0x6f6a62) {
  box(x, z, w, h, 1.4, color, 0, false, g);
  for (let y = .7; y < h - .8; y += 1.05) for (let i = -w / 2 + .6; i < w / 2 - .3; i += .95) box(x + i, z + .71, .46, .6, .04, rnd() > .88 ? 0xd58b3f : 0x161a1c, y, false, g);
  for (let i = -w / 2; i < w / 2; i += .8) { const t = rnd(1.3, .05); box(x + i + .4, z, .8, t, 1.4, color, h, false, g); if (t > .8) shape(G.cyl, 0x3a3530, x + i + .4, h + t + .25, z + .3, .02, .6, .02, g).rotation.z = rnd(.5, -.5); }
  box(x + rnd(w / 4, -w / 4), z + .72, w * .3, .7, .05, 0x211d1a, rnd(h * .6, .4), false, g);
  rubble(g, x, z + 1.1, Math.round(w * 2.4), w / 2);
}
const city = (g: THREE.Group, depth: number, colors = [0x6f6a62, 0x5f6264, 0x7a6858]) => {
  [[-7.4, 3.6, 5.2], [-3.4, 3, 3.6], [.4, 3.4, 4.6], [4.4, 2.8, 3], [8, 3.8, 5.6]].forEach(([x, w, h], i) => ruin(g, x, depth - rnd(1.6), w, h, colors[i % 3]));
};
const wreck = (g: THREE.Group, x: number, z: number, yaw: number) => {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = yaw; g.add(c);
  box(0, 0, 2.5, .55, 1.15, 0x4a3a33, .25, false, c); box(-.2, 0, 1.3, .5, 1.05, 0x2c2624, .8, false, c);
  for (const a of [-.85, .85]) for (const b of [-.6, .6]) shape(G.cyl, 0x141414, a, .27, b, .27, .18, .27, c).rotation.x = Math.PI / 2;
};
const heli = (g: THREE.Group, x: number, y: number, z: number) => {
  const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.set(0, -.5, -.07); g.add(h);
  shape(G.ball, 0x232a26, 0, 0, 0, .85, .42, .45, h); shape(G.box, 0x232a26, -1.35, .08, 0, 1.6, .15, .15, h); shape(G.box, 0x232a26, -2.15, .33, 0, .25, .55, .07, h);
  shape(G.box, 0x7fa0b0, .6, .06, 0, .35, .22, .6, h); shape(G.box, 0x141414, 0, .52, 0, 3.6, .04, .16, h).rotation.y = .5; shape(G.cyl, 0x141414, 0, .44, 0, .06, .14, .06, h);
  for (const s of [-.32, .32]) shape(G.box, 0x141414, 0, -.55, s, 1.4, .06, .06, h);
};
const tower = (g: THREE.Group, x: number, z: number) => {
  for (const a of [-.6, .6]) for (const b of [-.6, .6]) box(x + a, z + b, .14, 3, .14, 0x4b3b2a, 0, false, g);
  box(x, z, 1.8, .16, 1.8, 0x5d4a35, 3, false, g); box(x, z, 1.8, .6, .12, 0x4b3b2a, 3.16, false, g); box(x, z, 2, .14, 2, 0x384428, 4.3, false, g);
  for (const a of [-.8, .8]) box(x + a, z, .08, 1.2, .08, 0x4b3b2a, 3.1, false, g);
};

const ARTS: Record<string, Art> = {
  // soldat isolé dans une rue dévastée, silhouettes adverses au fond
  dm: { sky: [0x2b3442, 0xc9885a], ground: 0x45423a, cam: [1.35, 1.45, 3.4], look: [-.15, 1.25, -1], fog: 20, men: [[-.45, .6, -.3, BLUE, 'aim'], [-3.2, -6.4, .35, RED, 'stand'], [.9, -7.4, -.1, RED, 'aim'], [2.9, -5.6, -.45, RED, 'kneel']], props: g => { city(g, -9.5); wreck(g, 2.5, -2.6, .5); smoke(g, -2.6, -8); fire(g, 2.5, .95, -2.6, .7); rubble(g, -1.6, -2, 16, 1.4); } },
  // mêlée vue de haut : chacun vise quelqu'un d'autre
  ffa: { sky: [0x241f38, 0xb85a48], ground: 0x3c3830, cam: [0, 4.4, 6.2], look: [0, .6, -.8], fog: 22, men: [[-2.5, .3, 1.75, BLUE, 'aim'], [2.6, -.4, -1.4, RED, 'aim'], [-.6, -3.2, .25, RED, 'aim'], [1.5, -2.5, -2.2, BLUE, 'run'], [-.1, 1.4, 3.1, RED, 'kneel'], [-3, -2.6, .9, BLUE, 'guard']], props: g => { ruin(g, -5.4, -6, 3.4, 3, 0x5f6264); ruin(g, 5.2, -6.4, 3.8, 4, 0x6f6a62); ruin(g, 0, -8, 4, 2.4, 0x7a6858); crate(g, .2, -1.1, .85); sacks(g, -1.8, 1.5, 3); sacks(g, 2, 1, 3); rubble(g, 0, 0, 22, 3); smoke(g, 3.6, -4.2); } },
  // deux lignes face à face, rue au milieu
  tdm: { sky: [0x2d4154, 0xb9b3a2], ground: 0x55524a, cam: [0, 1.9, 6], look: [0, 1.15, -1], fog: 24, men: [[-2.1, .8, 1.5, BLUE, 'kneel'], [-2.9, -.4, 1.4, BLUE, 'aim'], [-3.7, -1.7, 1.3, BLUE, 'run'], [2.1, .8, -1.5, RED, 'kneel'], [2.9, -.4, -1.4, RED, 'aim'], [3.7, -1.7, -1.3, RED, 'run']], props: g => { city(g, -8.5); sacks(g, -1.2, .7, 2, 3); sacks(g, 1.2, .7, 2, 3); box(-5, -3.6, 2.4, 2.2, 1, 0x2d4a6e, 0, false, g); box(5, -3.6, 2.4, 2.2, 1, 0x6e332d, 0, false, g); flag(g, -4.6, -.6, BLUE, 3.2); flag(g, 3.9, -.6, RED, 3.2); wreck(g, .3, -3.6, 1.4); smoke(g, .4, -5); rubble(g, 0, -.5, 14, 1); } },
  // trois zones : A tenue, B disputée, C ennemie
  dom: { sky: [0x24404a, 0xd3bd85], ground: 0x5a5640, cam: [0, 4.6, 7.4], look: [0, .4, -2], fog: 30, men: [[-4, -.4, .5, BLUE, 'guard'], [-.9, -1.1, 1.1, BLUE, 'run'], [.9, -2.4, -1.1, RED, 'aim'], [4.1, -3.4, -.4, RED, 'guard'], [-1.8, 1.6, 2.7, BLUE, 'run']], props: g => {
    for (const [x, z, c, css, n] of [[-3.9, -1.2, BLUE, '#2f8cff', 'A'], [0, -2.2, 0xd58b3f, '#d58b3f', 'B'], [3.9, -3.8, RED, '#ff3b30', 'C']] as const) {
      shape(G.cyl, c, x, .006, z, 1.6, .01, 1.6, g); shape(G.cyl, 0x5a5640, x, .012, z, 1.42, .012, 1.42, g); flag(g, x, z, c, 2.2); badge(g, n, css, x, 3, z, .95);
    }
    ruin(g, -6, -8, 3.4, 3.2); ruin(g, .5, -9, 4.4, 2.2, 0x7a6858); ruin(g, 6.4, -8.4, 3, 4, 0x5f6264); tower(g, -2, -6); sacks(g, -2.2, .2, 4); sacks(g, 2.3, -1, 4); crate(g, 2.6, 1, .8); rubble(g, 0, 0, 18, 4);
  } },
  // le porteur au premier plan, poursuivi
  ctf: { sky: [0x453560, 0xf0a060], ground: 0x4f4a3c, cam: [.9, 1.35, 3.7], look: [-.15, 1.15, -.4], fog: 22, men: [[-.35, .7, .75, BLUE, 'run'], [-2.6, -1.6, 1, BLUE, 'aim'], [1.5, -3.2, -.75, RED, 'run'], [2.9, -4.6, -.5, RED, 'aim'], [.3, -5.6, -.2, RED, 'run']], props: g => { shape(G.cyl, 0x8a9096, -.66, 1.75, .5, .025, 1.5, .025, g); box(-1.1, .5, .82, .52, .03, RED, 1.9, false, g); city(g, -10, [0x7a6858, 0x5f6264, 0x6f6a62]); flag(g, 3.6, -5, RED); sacks(g, 2.6, -2.2, 3); crate(g, -2.4, -.8, .8); smoke(g, -2.2, -6, 6); rubble(g, 1, -1, 14, 2); } },
  // petit groupe retranché, menace au loin dans la fumée
  surv: { sky: [0x101822, 0x8a4a34], ground: 0x36342b, cam: [-1.9, 2.9, 5], look: [.5, .8, -2.4], fog: 19, men: [[-1.3, .9, 2.85, BLUE, 'kneel'], [.4, .5, -3.05, BLUE, 'aim'], [1.9, 1.2, -2.6, BLUE, 'guard'], [-3, -5.4, .25, RED, 'run'], [-1.4, -6.4, .1, RED, 'run'], [.4, -5.2, -.1, RED, 'aim'], [2, -6.8, -.3, RED, 'run'], [3.6, -4.8, -.6, RED, 'run'], [.9, -8.6, 0, RED, 'run'], [-2.3, -8.2, 0, RED, 'run'], [4.4, -7.8, -.3, RED, 'run']], props: g => { sacks(g, -1.4, 0, 4, 3); sacks(g, 1, -.4, 4, 3); box(-3.4, -.2, 1.4, 1, .25, 0x4d4436, 0, false, g).rotation.y = .5; box(3.4, -.1, 1.4, .9, .25, 0x4d4436, 0, false, g).rotation.y = -.4; crate(g, 2.9, 1, .9); city(g, -12, [0x3c3a38, 0x34373a, 0x403833]); smoke(g, -4, -7); smoke(g, 2.8, -9, 8); fire(g, -4, .6, -6.8, 1.1); fire(g, 4.8, .5, -9, .9); } },
  // entraînement : stand de tir, cibles et instructeur
  training: { sky: [0x6d8ba4, 0xdde0d2], ground: 0x6b6650, cam: [-2, 2.2, 4.4], look: [.6, 1, -2.4], fog: 34, men: [[-.4, .8, 3.05, BLUE, 'aim'], [-2.2, 0, 2.2, BLUE, 'stand']], props: g => {
    for (const x of [-1.6, .6, 2.8]) { const z = -5 - (x > 0 ? x * .4 : 0); box(x, z, .1, 1, .1, 0x4b3b2a, 0, false, g); for (const [r, c, o] of [[.55, 0xe8e6da, 0], [.36, 0xc64b43, .02], [.17, 0xe8e6da, .04]] as const) shape(G.cyl, c, x, 1.5, z + o, r, .05, r, g).rotation.x = Math.PI / 2; }
    for (const x of [-3.2, -1.2, .8, 2.8]) box(x, .2, 1.6, .12, .5, 0x5d4a35, .85, false, g), box(x, .2, .1, .85, .4, 0x4b3b2a, 0, false, g);
    sacks(g, -1, -7.5, 8, 3); sacks(g, 3.2, -7.8, 8, 3); tower(g, -5.5, -6); crate(g, 2.4, .8, .7); flag(g, -4.2, -2, 0x65745a, 3.4);
  } },
  // Bouclier de fer : l'escouade progresse vers un poste, appui aérien
  ironshield: { sky: [0x27394a, 0xd49a62], ground: 0x4c4638, cam: [.6, 1.5, 4.6], look: [0, 1.5, -2], fog: 26, men: [[-1.4, .9, 2.9, BLUE, 'kneel'], [.1, -.2, 3.1, BLUE, 'run'], [1.5, .6, -2.85, BLUE, 'run']], props: g => { heli(g, -2.6, 3.4, -5); tower(g, 3.8, -6); ruin(g, -.4, -9.5, 5, 3, 0x5a5f52); ruin(g, -6.6, -8, 3.2, 2.4); sacks(g, 2.6, -2.4, 4); sacks(g, -2.8, -1.6, 3); box(1.2, -7, 3, .5, .3, 0x3f4a2e, 0, false, g); smoke(g, 5, -8.5); } },
  // Reconquête : assaut d'un carrefour en flammes
  reconquete: { sky: [0x341f2a, 0xe07a3e], ground: 0x433a32, cam: [-1.4, 1.3, 4], look: [.4, 1.25, -2], fog: 22, men: [[.5, 1, 2.6, BLUE, 'run'], [-1.5, -.8, 2.9, BLUE, 'aim'], [2.4, -.6, -2.7, BLUE, 'kneel'], [-.2, -5.6, .15, RED, 'aim']], props: g => { city(g, -8.6, [0x5d5048, 0x4c4a4c, 0x6a5242]); wreck(g, -2.4, -3.6, -.35); fire(g, -2.4, 1.1, -3.5, 1.2); smoke(g, -2.6, -4, 8); flag(g, 1.9, -5, 0xd58b3f, 3.4); rubble(g, .5, -1.5, 30, 2.6); } },
  // Défense : la position tenue, vue derrière les sacs
  defense: { sky: [0x1d3040, 0xa9b2ac], ground: 0x4d4b42, cam: [2.5, 2.5, 3.6], look: [-.8, .8, -2.6], fog: 24, men: [[.2, .5, -2.75, BLUE, 'kneel'], [-1.7, .8, 3, BLUE, 'aim'], [1.9, 1.4, -2.4, BLUE, 'stand'], [-3.4, -6, .4, RED, 'run'], [-1.2, -7.2, .1, RED, 'run'], [.8, -6.4, -.15, RED, 'run']], props: g => { sacks(g, -1.8, -.1, 5, 3); sacks(g, .9, -.3, 4, 3); tower(g, 3.4, -2.2); box(-4.4, -1.4, .3, 1.6, 2.6, 0x77756c, 0, false, g); crate(g, 1.4, 2, .7); flag(g, 2.2, .6, BLUE, 3.4); city(g, -11, [0x62655f, 0x55595c, 0x6b6258]); smoke(g, -4.5, -8); } },
  // Sabotage : infiltration de nuit près d'une antenne
  sabotage: { sky: [0x070d18, 0x27405a], ground: 0x23261f, cam: [-1.5, 1.6, 3.8], look: [.8, 1.4, -2.4], fog: 18, men: [[-.2, .8, 2.5, BLUE, 'kneel'], [-1.7, -.2, 2.2, BLUE, 'kneel'], [2.7, -4.6, -1.3, RED, 'stand']], props: g => {
    for (let i = 0; i < 7; i++) { const y = i * .75, s = .85 - i * .09; box(1.9, -6, s * 2, .06, .06, 0x6a7078, y, false, g); for (const a of [-s, s]) box(1.9 + a, -6, .07, .8, .07, 0x6a7078, y, false, g); }
    sprite(g, puff('255,60,50'), 1.9, 5.3, -6, .6, 1, true); shape(G.cyl, 0xb8bcc0, 1.25, 3.4, -5.7, .6, .08, .6, g).rotation.set(1.2, 0, .5); shape(G.ball, 0xb8bcc0, 2.35, 2.5, -5.75, .3, .3, .12, g); box(-.4, -6.6, 2.6, 1.7, 1.4, 0x343b36, 0, false, g); box(-.4, -5.88, .5, .4, .04, 0xd58b3f, .8, false, g);
    for (let x = -6; x < 6; x += 1.1) box(x, -3.4, .06, 1.2, .06, 0x50555a, 0, false, g); for (const y of [.5, 1.1]) box(0, -3.4, 12, .025, .025, 0x50555a, y, false, g);
    crate(g, -2.6, .4, .9); fire(g, 3.3, 1.9, -6.2, .45);
  } },
  // couverture de la campagne : le héros de face, la station Kessar derrière lui
  campaign: { sky: [0x151f2e, 0xc47a42], ground: 0x2c2e26, cam: [.75, 1.15, 2.7], look: [-.45, 1.45, -1.5], fov: 34, fog: 24, men: [[.2, .5, .3, BLUE, 'guard'], [-2.9, -3.6, .6, BLUE, 'stand'], [-1.8, -4.6, .4, BLUE, 'kneel']], props: g => {
    sprite(g, puff('255,190,120'), -2.4, 3, -13, 6, .9, true); shape(G.cone, 0x232a33, -6, 2.4, -15, 5, 5, 3, g); shape(G.cone, 0x2a3038, 2, 3, -16, 6, 6.4, 3, g); shape(G.cone, 0x1e252d, 8, 2, -14, 4, 4.2, 3, g);
    ruin(g, -3.6, -9, 3.6, 2.4, 0x3a3d3a); tower(g, 2.6, -7); heli(g, -3.4, 3.1, -8); smoke(g, -5.4, -8, 8); fire(g, -3, .5, -7.6, .8);
  } },
};

function gradient([top, bottom]: [number, number]) {
  const c = Object.assign(document.createElement('canvas'), { width: 2, height: 128 }), x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 100), hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  g.addColorStop(0, hex(top)); g.addColorStop(1, hex(bottom)); x.fillStyle = g; x.fillRect(0, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const artUrl: Record<string, string> = {};
// rend les images et les expose à la feuille de style (--art-<sujet>)
export function modeArt(renderer: THREE.WebGLRenderer) {
  const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  Object.entries(ARTS).forEach(([id, art], n) => {
    seed = 97 + n * 131;
    const scene = new THREE.Scene(), sky = gradient(art.sky); scene.background = sky; scene.fog = new THREE.Fog(art.sky[1], 7, art.fog ?? 24);
    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3a3325, 1.1)); lit(scene, .45);
    for (const [c, i, x, y, z] of [[0xfff0d6, 2.4, 3, 4, 3], [0x8fb4ff, 1.4, -4, 3, -2]]) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); }
    const g = new THREE.Group(); scene.add(g);
    // sol mat : sans reflet du ciel, pour qu'il ne paraisse pas mouillé
    const soil = new THREE.MeshLambertMaterial({ color: art.ground }), plane = new THREE.PlaneGeometry(40, 30), floor = new THREE.Mesh(plane, soil);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -.001, -6); floor.receiveShadow = true; g.add(floor); spent.push(soil, plane);
    rubble(g, 0, -2, 40, 7); art.props?.(g);
    art.men.forEach(([x, z, yaw, team, pose, y], i) => {
      const s = buildSoldier((i + n) % 3, i % 2, scene); s.team(team); s.root.position.set(x, y ?? 0, z); s.root.rotation.y = yaw; g.add(s.root);
      if (pose === 'run') { s.legs[0].rotation.x = -.75; s.legs[1].rotation.x = .55; s.knees[0].rotation.x = .45; s.knees[1].rotation.x = 1.05; s.aim.rotation.x = .35; s.up.rotation.x = .16; }
      else if (pose === 'guard') { s.aim.rotation.x = .45; s.legs[0].rotation.z = -.06; s.legs[1].rotation.z = .06; }
      // un genou à terre : cuisse avant horizontale, tibia arrière replié
      else if (pose === 'kneel') { s.root.position.y -= .42; s.legs[0].rotation.x = -1.45; s.knees[0].rotation.x = 1.5; s.legs[1].rotation.x = .12; s.knees[1].rotation.x = 1.55; }
      else if (pose === 'stand') s.aim.rotation.x = .6;
      else { s.legs[0].rotation.x = -.18; s.legs[1].rotation.x = .16; s.knees[0].rotation.x = .18; }
    });
    const cam = new THREE.PerspectiveCamera(art.fov ?? 38, W / H, .1, 80); cam.position.set(...art.cam); cam.lookAt(...art.look);
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
    artUrl[id] = renderer.domElement.toDataURL('image/jpeg', .84);
    document.documentElement.style.setProperty(`--art-${id}`, `url(${artUrl[id]})`);
    sky.dispose(); spent.forEach(x => x.dispose()); spent = [];
  });
  renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false);
}
