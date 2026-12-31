// Décors du village de Noël en guerre : maisons enneigées, sapin, bonshommes de neige, cadeaux, marché, église.
// Présentation seule : les collisions sont posées par la map.
import * as THREE from 'three';
import { as, limb, Part } from './parts';
import { mesh, sandbagWall } from './crates';

const bx = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0): Part => ['box', c, x, y, z, w, h, d, rx, ry, rz];
const ball = (c: number, x: number, y: number, z: number, r: number, ry = r, rz = r): Part => ['ball', c, x, y, z, r, ry, rz];
export const SNOW = as('snow', 0xeef3fa), SNOW2 = as('snow', 0xd9e3f0);
const RED = as('fabric', 0xb3202a), GREEN = as('foliage', 0x1f4a30), GREEN2 = as('foliage', 0x2b5c3b), GOLD = as('metal', 0xe0b23c), WHITE = as('plaster', 0xf2f0ea), WOOD = as('wood', 0x6b4628), WOOD2 = as('wood', 0x8d6238),
  IRON = as('metal', 0x23272c), COAL = as('rubber', 0x151515), CARROT = as('plaster', 0xe07a1f), BRICK = as('brick', 0x9a4a36), STONE = as('brick', 0x9b948a);

// ampoules : petites billes lumineuses et halo doux, en deux séries qui scintillent à tour de rôle
const TINTS = [0xffd27a, 0xff4a3d, 0x5dd36a, 0x6fb6ff, 0xfff4d6];
let dot: THREE.Texture | undefined;
function halo() {
  if (dot) return dot;
  const n = 32, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - n / 2 + .5, y - n / 2 + .5) / (n / 2), a = Math.max(0, 1 - d); data.set([255, 255, 255, a * a * 255], (y * n + x) * 4); }
  const t = new THREE.DataTexture(data, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return dot = t;
}
export class Bulbs {
  private sets = [0, 1].map(() => ({ pos: [] as number[], col: [] as number[] }));
  private n = 0;
  add(x: number, y: number, z: number, tint = this.n) { const s = this.sets[this.n++ % 2], c = new THREE.Color(TINTS[tint % TINTS.length]); s.pos.push(x, y, z); s.col.push(c.r, c.g, c.b); }
  // guirlande tendue entre deux points, avec sa flèche ; renvoie le fil
  string(a: number[], b: number[], sag = .5, step = .55): Part[] {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(len / step)), out: Part[] = [];
    const at = (t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) { const p = at((i + .5) / n); this.add(p[0], p[1] - .06, p[2]); }
    for (let i = 0; i < 6; i++) out.push(limb(IRON, at(i / 6), at((i + 1) / 6), .018));
    return out;
  }
  build(parent: THREE.Object3D) {
    this.sets.forEach((s, k) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
      for (const [size, opacity, glow] of [[.09, 1, false], [.55, .5, true]] as const) {
        const m = new THREE.PointsMaterial({ size, vertexColors: true, map: halo(), transparent: true, depthWrite: false, opacity, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
        const p = new THREE.Points(g, m); p.raycast = () => {};
        p.onBeforeRender = () => { m.opacity = opacity * (.72 + .28 * Math.sin(performance.now() / 420 + k * Math.PI)); };
        parent.add(p);
      }
    });
  }
}

export function snowman(x: number, z: number, turn: number, parent: THREE.Object3D, i = 0) {
  const scarf = [RED, as('fabric', 0x1f5f8a), as('fabric', 0x2f6b3a)][i % 3];
  const p: Part[] = [ball(SNOW, 0, .42, 0, .5, .46, .5), ball(SNOW, 0, 1.08, 0, .36, .34, .36), ball(SNOW, 0, 1.6, 0, .25),
    limb(CARROT, [0, 1.6, .22], [0, 1.58, .52], .07), ball(COAL, -.09, 1.69, .21, .032), ball(COAL, .09, 1.69, .21, .032),
    ...[-.1, -.05, 0, .05, .1].map(k => ball(COAL, k, 1.5 - .035 * (1 - k * k * 90), .225, .018)), ...[1.2, 1.07, .94].map(y => ball(COAL, 0, y, .355, .032)),
    ['ring', scarf, 0, 1.38, 0, .24, .24, .5, Math.PI / 2], bx(scarf, .12, 1.18, .3, .11, .38, .05, -.15, 0, .1),
    limb(WOOD, [-.3, 1.12, 0], [-.85, 1.42, .1], .06), limb(WOOD, [-.66, 1.33, .06], [-.72, 1.55, .1], .03), limb(WOOD, [.3, 1.12, 0], [.82, 1.3, .12], .06), limb(WOOD, [.66, 1.25, .1], [.84, 1.13, .14], .03)];
  // coiffe : bonnet, haut-de-forme ou casque militaire
  if (i % 3 === 2) p.push(['ball', as('metal', 0x4f5a37), 0, 1.79, 0, .29, .18, .29], ['cyl', as('metal', 0x3c4529), 0, 1.76, 0, .31, .03, .31]);
  else if (i % 3 === 1) p.push(['cone', RED, 0, 1.98, 0, .23, .4, .23], ball(WHITE, 0, 2.2, 0, .07), ['ring', WHITE, 0, 1.8, 0, .22, .22, .45, Math.PI / 2]);
  else p.push(['cyl', COAL, 0, 1.8, 0, .28, .03, .28], ['cyl', COAL, 0, 1.97, 0, .18, .34, .18], ['cyl', RED, 0, 1.85, 0, .185, .06, .185]);
  return mesh(p, x, 0, z, parent, turn);
}
export function gift(w: number, h: number, x: number, y: number, z: number, i: number): Part[] {
  const paper = as('plaster', [0xb3202a, 0x1f6b3c, 0x2a4f9a, 0xd9a21f, 0x7a2f7f][i % 5]), ribbon = i % 5 === 3 ? RED : GOLD;
  return [bx(paper, x, y + h / 2, z, w, h, w), bx(paper, x, y + h + .02, z, w + .06, .08, w + .06), bx(ribbon, x, y + h / 2, z, w * .16, h + .012, w + .012), bx(ribbon, x, y + h / 2, z, w + .012, h + .012, w * .16),
    bx(ribbon, x, y + h + .065, z, w + .07, .012, w * .16), bx(ribbon, x, y + h + .066, z, w * .16, .012, w + .07),
    ['ring', ribbon, x - w * .12, y + h + .13, z, w * .14, w * .1, w * .2, 0, 0, .5], ['ring', ribbon, x + w * .12, y + h + .13, z, w * .14, w * .1, w * .2, 0, 0, -.5], ball(ribbon, x, y + h + .09, z, w * .07)];
}
export function firTree(x: number, z: number, s: number, parent: THREE.Object3D, bulbs?: Bulbs) {
  const p: Part[] = [['cyl', WOOD, 0, s * .5, 0, s * .16, s, s * .16]];
  for (let i = 0; i < 5; i++) {
    const r = s * (1.35 - i * .22), y = s * (1.15 + i * .55);
    p.push(['pine', i % 2 ? GREEN2 : GREEN, 0, y, 0, r, s * 1.05, r, 0, i * .7], ['cone', SNOW, 0, y + s * .24, 0, r * .42, s * .38, r * .42, 0, i * 1.3]);
    if (bulbs) for (let k = 0; k < 14 - i * 2; k++) {
      const a = k / (14 - i * 2) * Math.PI * 2 + i, rr = r * .92, yy = y - s * .34 + (k % 3) * s * .06;
      bulbs.add(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr);
      if (k % 2) p.push(ball(as('metal', [0xc3242c, 0xe0b23c, 0x2f62a8][k % 3]), Math.cos(a + .25) * r * .82, yy + s * .1, Math.sin(a + .25) * r * .82, s * .075));
    }
  }
  if (bulbs) { const top = s * 4.05; for (let k = 0; k < 5; k++) p.push(['cone', GOLD, Math.sin(k * 1.2566) * s * .17, top + Math.cos(k * 1.2566) * s * .17, 0, s * .08, s * .3, s * .08, 0, 0, -k * 1.2566]); p.push(ball(GOLD, 0, top, 0, s * .11)); bulbs.add(x, top, z + s * .12, 0); }
  return mesh(p, x, 0, z, parent);
}
export function lamppost(x: number, z: number, parent: THREE.Object3D, bulbs: Bulbs) {
  const p: Part[] = [['cyl', IRON, 0, 1.7, 0, .07, 3.4, .07], ['cyl', IRON, 0, .12, 0, .17, .24, .17], bx(IRON, 0, 3.55, 0, .34, .04, .34), ['cone', IRON, 0, 3.78, 0, .28, .22, .28], ball(SNOW, 0, 3.88, 0, .16, .07, .16),
    ball(as('plaster', 0xffe6a8), 0, 3.4, 0, .13, .16, .13), ...[-1, 1].flatMap(a => [-1, 1].map(b => bx(IRON, a * .14, 3.38, b * .14, .025, .34, .025))),
    ['ring', GREEN, .06, 2.7, .1, .28, .28, .6], ball(RED, .06, 2.42, .16, .07), bx(RED, .02, 2.3, .16, .06, .2, .02, 0, 0, .3)];
  bulbs.add(x, 3.4, z, 0); bulbs.add(x + .06, 2.95, z + .16, 1);
  return mesh(p, x, 0, z, parent);
}
// sucre d'orge géant
export function candyCane(x: number, z: number, turn: number, parent: THREE.Object3D) {
  const p: Part[] = [];
  for (let i = 0; i < 9; i++) p.push(['cyl', i % 2 ? WHITE : RED, 0, .1 + i * .2, 0, .09, .21, .09]);
  for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI, b = (i + .5) / 6 * Math.PI; p.push(limb(i % 2 ? RED : WHITE, [.28 - .28 * Math.cos(a), 1.85 + .28 * Math.sin(a), 0], [.28 - .28 * Math.cos(b), 1.85 + .28 * Math.sin(b), 0], .17)); }
  return mesh(p, x, 0, z, parent, turn);
}
// étal du marché de Noël (3 × 1,4 m)
export function stall(x: number, z: number, parent: THREE.Object3D, bulbs: Bulbs, i: number) {
  const p: Part[] = [bx(WOOD2, 0, .5, 0, 3, 1, 1.4), bx(WOOD, 0, 1.03, 0, 3.15, .08, 1.55)];
  for (let k = -1.4; k <= 1.4; k += .2) p.push(bx(WOOD, k, .5, .72, .035, .94, .02));
  for (const sx of [-1.45, 1.45]) for (const sz of [-.65, .65]) p.push(bx(WOOD, sx, 1.75, sz, .1, 1.5, .1));
  for (let k = 0; k < 10; k++) { const c = k % 2 ? WHITE : i % 2 ? as('fabric', 0x1f6b3c) : RED, sx = -1.44 + k * .32; p.push(bx(c, sx, 2.68, -.38, .32, .05, .92, -.36), bx(c, sx, 2.68, .38, .32, .05, .92, .36), bx(c, sx, 2.4, .86, .3, .18, .03)); }
  p.push(bx(SNOW, 0, 2.87, 0, 3.15, .08, .55), ...gift(.32, .24, -.9, 1.07, .1, i), ...gift(.24, .18, -.45, 1.07, -.2, i + 2));
  // pains d'épices, bocaux et guirlande
  for (let k = 0; k < 6; k++) p.push(['cyl', as('wood', 0xa8632c), .05 + k * .24, 1.11, .28, .1, .06, .1], ['cyl', as('metal', [0xc3242c, 0x2f8a4a, 0xe0b23c][k % 3]), .1 + k * .22, 1.22, -.28, .075, .24, .075]);
  const m = mesh(p, x, 0, z, parent);
  mesh(bulbs.string([x - 1.5, 2.35, z + .9], [x + 1.5, 2.35, z + .9], .18, .3), 0, 0, 0, parent);
  return m;
}
export function sleigh(x: number, z: number, turn: number, parent: THREE.Object3D) {
  const p: Part[] = [bx(RED, 0, .62, 0, 1.3, .12, 2.6), bx(RED, -.66, .95, -.1, .08, .6, 2.3), bx(RED, .66, .95, -.1, .08, .6, 2.3), bx(RED, 0, 1.15, -1.3, 1.36, 1, .1, -.22), bx(RED, 0, .92, 1.25, 1.36, .5, .1, .5), bx(GOLD, 0, 1.28, -.1, 1.45, .06, .06)];
  for (const s of [-.6, .6]) { p.push(bx(GOLD, s, .1, 0, .08, .08, 2.9), limb(GOLD, [s, .1, 1.4], [s, .38, 1.72], .09), limb(GOLD, [s, .38, 1.72], [s, .62, 1.58], .08)); for (const k of [-.8, .8]) p.push(bx(GOLD, s, .34, k, .07, .46, .07)); }
  p.push(...gift(.55, .45, -.25, .68, -.5, 0), ...gift(.45, .35, .28, .68, .1, 1), ...gift(.36, .5, .2, .68, -.75, 2), ...gift(.4, .3, -.2, .68, .55, 3), ball(as('fabric', 0x8a6a45), 0, 1.45, -.75, .38, .5, .34), ['ring', GOLD, 0, 1.88, -.75, .14, .14, .5, Math.PI / 2]);
  return mesh(p, x, 0, z, parent, turn);
}
// habillage d'une maison : toit à deux pans enneigé, cheminée, fenêtres éclairées, couronne et guirlandes
export function chalet(x: number, z: number, w: number, d: number, h: number, parent: THREE.Object3D, bulbs: Bulbs, i: number) {
  const roof = as('wood', [0x5c2f26, 0x3f4a52, 0x4a3526, 0x2f4a38][i % 4]), rise = 1.9, half = d / 2 + .55, slope = Math.hypot(half, rise), a = Math.atan2(rise, half);
  const p: Part[] = [];
  for (const s of [-1, 1]) {
    p.push(bx(roof, 0, h + .2 + rise / 2, s * half / 2, w + .9, .14, slope, s * a), bx(SNOW, 0, h + .36 + rise / 2, s * (half / 2 - .06), w + .96, .2, slope - .22, s * a));
    // pignons
    for (let k = 0; k < 6; k++) { const t = 1 - (k + .5) / 6; p.push(bx(as('wood', 0x7a5232), s * (w / 2), h + .2 + rise * (k + .5) / 6, 0, .2, rise / 6 + .01, d * t)); }
    // glaçons sous le rebord
    for (let k = -w / 2; k <= w / 2; k += .34) p.push(['cone', as('snow', 0xcfe4f8), k, h + .12 - .06 * Math.abs(Math.sin(k * 7)), s * (half - .02), .035, .22 + .14 * Math.abs(Math.sin(k * 5)), .035, Math.PI]);
  }
  p.push(bx(SNOW, 0, h + .42 + rise, 0, w + .96, .16, .45), bx(BRICK, w / 4, h + 1.9, -d / 5, .7, 1.7, .7), bx(SNOW, w / 4, h + 2.8, -d / 5, .82, .14, .82));
  // fenêtres chaudes sur les côtés, encadrées, et couronne au-dessus des portes
  for (const s of [-1, 1]) {
    for (const t of [-d / 4, d / 4]) p.push(bx(as('plaster', 0xffca63), s * (w / 2 + .33), 1.9, t, .02, .86, 1.2), bx(WOOD, s * (w / 2 + .35), 1.9, t, .03, .86, .06), bx(WOOD, s * (w / 2 + .35), 1.9, t, .03, .06, 1.2), bx(SNOW, s * (w / 2 + .36), 1.33, t, .16, .1, 1.7));
    p.push(['ring', GREEN, 0, 3.05, s * (d / 2 + .3), .32, .32, .9], bx(RED, 0, 2.74, s * (d / 2 + .34), .22, .12, .04), ball(RED, -.22, 3.2, s * (d / 2 + .34), .05), ball(GOLD, .24, 2.95, s * (d / 2 + .34), .05));
    p.push(...bulbs.string([x - w / 2, h - .05, z + s * (half - .05)], [x, h - .05, z + s * (half - .05)], .25, .42).map((q): Part => [q[0], q[1], q[2] - x, q[3], q[4] - z, ...q.slice(5)] as unknown as Part));
    p.push(...bulbs.string([x, h - .05, z + s * (half - .05)], [x + w / 2, h - .05, z + s * (half - .05)], .25, .42).map((q): Part => [q[0], q[1], q[2] - x, q[3], q[4] - z, ...q.slice(5)] as unknown as Part));
  }
  for (const s of [-1, 1]) for (const t of [-d / 4, d / 4]) bulbs.add(x + s * (w / 2 + .4), 2.4, z + t, 0);
  return mesh(p, x, 0, z, parent);
}
// décor lointain : église au clocher éclairé, maisons et sapins hors de l'enceinte
export function backdrop(parent: THREE.Object3D, bulbs: Bulbs, r: (a: number, b: number) => number) {
  const church: Part[] = [bx(STONE, 0, 4, 0, 9, 8, 13), bx(as('wood', 0x3f4a52), -2.4, 9.6, 0, 5.8, .3, 13.4, 0, 0, .7), bx(as('wood', 0x3f4a52), 2.4, 9.6, 0, 5.8, .3, 13.4, 0, 0, -.7), bx(SNOW, -2.45, 9.85, 0, 5.4, .2, 13, 0, 0, .7), bx(SNOW, 2.45, 9.85, 0, 5.4, .2, 13, 0, 0, -.7),
    bx(STONE, 0, 7.5, 7.6, 4.4, 15, 4.4), ['cone', as('wood', 0x2f3a44), 0, 18.6, 7.6, 3.3, 7, 3.3], ['cone', SNOW, 0, 19.8, 7.6, 2.2, 4.6, 2.2], bx(GOLD, 0, 22.8, 7.6, .14, 1.5, .14), bx(GOLD, 0, 23.1, 7.6, .8, .14, .14),
    ['cyl', WHITE, 0, 13, 9.83, 1.1, .08, 1.1, Math.PI / 2], bx(IRON, 0, 13.35, 9.9, .09, .75, .04), bx(IRON, .25, 13, 9.9, .55, .09, .04), bx(as('plaster', 0xffb648), 0, 4.6, 9.86, 1.5, 3, .06), ['cyl', as('plaster', 0xffb648), 0, 6.1, 9.86, .75, .06, .75, Math.PI / 2]];
  for (const s of [-1, 1]) for (const k of [-4, 0, 4]) church.push(bx(as('plaster', 0xffb648), s * 4.53, 4, k, .04, 2.6, 1.1));
  mesh(church, 0, 0, -56, parent);
  for (let i = 0; i < 26; i++) {
    const side = i % 4, t = r(-44, 44), far = r(47, 56), x = side === 0 ? far : side === 1 ? -far : t, z = side === 2 ? far : side === 3 ? -far : t;
    if (side === 3 && Math.abs(x) < 12) continue;
    const w = r(5, 8), h = r(3, 6), wall = as(i % 2 ? 'brick' : 'plaster', [0xa0553f, 0xd9ccb4, 0x8a9aa8, 0xb98d5a][i % 4]);
    const p: Part[] = [bx(wall, 0, h / 2, 0, w, h, w), ['cone', as('wood', 0x3f3430), 0, h + 1.4, 0, w * .8, 2.8, w * .8, 0, Math.PI / 4], ['cone', SNOW, 0, h + 1.85, 0, w * .56, 2, w * .56, 0, Math.PI / 4]];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const u of [-w / 4, w / 4]) if ((i + u > 0 ? 1 : 0) + dx !== 2) p.push(bx(as('plaster', 0xffc766), dx * (w / 2 + .02) + dz * u, h * .55, dz * (w / 2 + .02) + dx * u, dx ? .03 : .8, .9, dz ? .03 : .8));
    mesh(p, x, 0, z, parent);
  }
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; firTree(Math.cos(a) * r(58, 68), Math.sin(a) * r(58, 68), r(1.6, 2.8), parent); }
}
export const snowPile = (x: number, z: number, s: number, parent: THREE.Object3D) => mesh([ball(SNOW2, 0, 0, 0, s, s * .34, s * .8), ball(SNOW, s * .45, 0, s * .2, s * .55, s * .24, s * .5)], x, .02, z, parent);
export const barrier = (x: number, z: number, parent: THREE.Object3D) => mesh([...sandbagWall(3.6, 3), ball(SNOW, -.8, 1.04, 0, .8, .09, .3), ball(SNOW, .9, 1.02, 0, .6, .08, .28)], x, 0, z, parent);
