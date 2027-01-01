// « Réveillon 2027 » : la place en fête, la nuit. Chiffres géants, scène et platines, buffets, ballons,
// barrières de foule et feux d'artifice. Tout est construit par le code.
import * as THREE from 'three';
import { mesh } from './crates';
import { Part, limb } from './parts';
import { Bulbs } from './xmas';
import { KIND, Kind } from './matter';

const as = (k: Kind, c: number) => c + (KIND[k] + 1) * 2 ** 32;
const bx = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0): Part => ['box', c, x, y, z, w, h, d, rx, ry, rz];
const ball = (c: number, x: number, y: number, z: number, r: number, ry = r, rz = r): Part => ['ball', c, x, y, z, r, ry, rz];
const cyl = (c: number, x: number, y: number, z: number, r: number, h: number, rx = 0, rz = 0): Part => ['cyl', c, x, y, z, r, h, r, rx, 0, rz];
const GOLD = as('metal', 0xe0b23c), STEEL = as('metal', 0x9aa0a8), IRON = as('metal', 0x2a2c33), BLACK = as('rubber', 0x14151a), CLOTH = as('fabric', 0xf0ede4), VELVET = as('fabric', 0x3a1f66), BOTTLE = as('metal', 0x1e4a2c), FOIL = as('metal', 0xd9b24a), WOOD = as('wood', 0x5a3c28);
const PARTY = [0xc3286a, 0x2f7ad0, 0xe0b23c, 0x2fa86a, 0x8a3fc0, 0xd9d9e2];

// segments d'un chiffre : haut, haut droit, bas droit, bas, bas gauche, haut gauche, milieu
const DIGITS: Record<string, string> = { '0': 'abcdef', '2': 'abged', '7': 'abc' };
export function year(x: number, z: number, parent: THREE.Object3D, bulbs: Bulbs, text = '2027') {
  const p: Part[] = [], W = 1.3, H = 2.4, T = .28, gap = .5, total = text.length * W + (text.length - 1) * gap;
  [...text].forEach((ch, i) => {
    const cx = -total / 2 + i * (W + gap) + W / 2, base = .9;
    const seg: Record<string, [number, number, boolean]> = { a: [0, H, true], b: [W / 2, H * .75, false], c: [W / 2, H * .25, false], d: [0, 0, true], e: [-W / 2, H * .25, false], f: [-W / 2, H * .75, false], g: [0, H / 2, true] };
    for (const s of DIGITS[ch]) {
      const [sx, sy, flat] = seg[s], len = flat ? W + T : H / 2 + T;
      p.push(bx(GOLD, cx + sx, base + sy, 0, flat ? len : T, flat ? T : len, .34));
      for (let t = -len / 2 + .15; t < len / 2; t += .3) bulbs.add(x + cx + sx + (flat ? t : 0), base + sy + (flat ? 0 : t), z + .2, s.charCodeAt(0) % 2 ? 0 : 4);
    }
  });
  p.push(bx(VELVET, 0, .35, 0, total + 1.2, .7, 1.2), bx(GOLD, 0, .72, 0, total + 1.3, .06, 1.3), bx(GOLD, 0, .04, 0, total + 1.3, .08, 1.3));
  return mesh(p, x, 0, z, parent);
}
// horloge géante sur le point de sonner minuit
export function clockTower(x: number, z: number, parent: THREE.Object3D, bulbs: Bulbs) {
  const p: Part[] = [bx(as('brick', 0x6a4a52), 0, 2, 0, 2.2, 4, 2.2), bx(GOLD, 0, 4.05, 0, 2.5, .14, 2.5), bx(as('plaster', 0x3a3448), 0, 5.1, 0, 2, 2, 2), ['cone', as('metal', 0x2f3a4a), 0, 6.9, 0, 1.6, 1.6, 1.6, 0, Math.PI / 4], ball(GOLD, 0, 7.8, 0, .2)];
  for (const s of [-1, 1]) {
    p.push(cyl(as('plaster', 0xf6f1dc), 0, 5.1, s * 1.02, .78, .04, Math.PI / 2), ['ring', GOLD, 0, 5.1, s * 1.05, .82, .82, .5],
      bx(IRON, -.02, 5.4, s * 1.07, .08, .6, .03, 0, 0, .05 * s), bx(IRON, -.03, 5.33, s * 1.08, .12, .46, .03, 0, 0, .12 * s));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push(bx(IRON, Math.sin(a) * .66, 5.1 + Math.cos(a) * .66, s * 1.06, .04, .12, .02, 0, 0, -a)); bulbs.add(x + Math.sin(a) * .9, 5.1 + Math.cos(a) * .9, z + s * 1.1, 0); }
  }
  return mesh(p, x, 0, z, parent);
}
// platines : table, deux disques, table de mixage et deux enceintes (3 × 1,2 m)
export function djBooth(x: number, z: number, parent: THREE.Object3D, bulbs: Bulbs, i: number) {
  const tint = as('fabric', PARTY[i % PARTY.length]);
  const p: Part[] = [bx(BLACK, 0, .55, 0, 2, 1.1, .9), bx(tint, 0, .55, .47, 1.9, .8, .03), bx(STEEL, 0, 1.13, 0, 2.1, .05, 1)];
  for (const s of [-.6, .6]) p.push(cyl(BLACK, s, 1.19, 0, .34, .05), cyl(tint, s, 1.22, 0, .1, .02), bx(STEEL, s + .24, 1.24, -.2, .04, .03, .34, 0, .6));
  p.push(bx(IRON, 0, 1.2, 0, .42, .08, .6));
  for (let k = 0; k < 4; k++) p.push(cyl(STEEL, -.12 + k * .08, 1.27, -.1 + (k % 2) * .15, .025, .05));
  for (const s of [-1.45, 1.45]) p.push(bx(BLACK, s, .8, 0, .62, 1.6, .6), cyl(IRON, s, .55, .31, .22, .03, Math.PI / 2), cyl(STEEL, s, .55, .33, .06, .03, Math.PI / 2), cyl(IRON, s, 1.18, .31, .16, .03, Math.PI / 2));
  mesh(bulbs.string([x - 1.7, 1.9, z + .35], [x + 1.7, 1.9, z + .35], .25, .28), 0, 0, 0, parent);
  return mesh(p, x, 0, z, parent);
}
// buffet du réveillon : nappe, bouteilles de champagne, coupes, pièce montée
export function buffet(x: number, z: number, parent: THREE.Object3D, i: number) {
  const p: Part[] = [bx(CLOTH, 0, .55, 0, 2.6, 1, 1.1), bx(as('fabric', PARTY[i % PARTY.length]), 0, .98, 0, 2.66, .08, 1.16), bx(CLOTH, 0, 1.05, 0, 2.7, .05, 1.2)];
  for (let k = 0; k < 5; k++) { const bx_ = -1.05 + k * .24; p.push(cyl(BOTTLE, bx_, 1.25, -.25 + (k % 2) * .16, .065, .34), cyl(BOTTLE, bx_, 1.47, -.25 + (k % 2) * .16, .028, .12), cyl(FOIL, bx_, 1.55, -.25 + (k % 2) * .16, .032, .07)); }
  for (let k = 0; k < 8; k++) { const gx = -.1 + (k % 4) * .16, gz = .12 + Math.floor(k / 4) * .2; p.push(cyl(STEEL, gx, 1.09, gz, .032, .01), cyl(STEEL, gx, 1.15, gz, .006, .12), ['cone', as('metal', 0xf2dfa0), gx, 1.25, gz, .04, .1, .04, Math.PI]); }
  [.3, .22, .14].forEach((r, k) => p.push(cyl(as('plaster', 0xf6e9d4), .9, 1.14 + k * .15, 0, r, .14), ['ring', GOLD, .9, 1.08 + k * .15, 0, r, r, .35, Math.PI / 2]));
  p.push(ball(GOLD, .9, 1.58, 0, .06));
  return mesh(p, x, 0, z, parent);
}
export function balloons(x: number, z: number, parent: THREE.Object3D, i: number) {
  const p: Part[] = [bx(IRON, 0, .08, 0, .3, .16, .3)];
  for (let k = 0; k < 6; k++) { const a = k * 2.4 + i, rr = .14 + (k % 3) * .14, h = 2.1 + (k % 4) * .28, bx_ = Math.cos(a) * rr, bz = Math.sin(a) * rr, c = as('metal', PARTY[(i + k) % PARTY.length]); p.push(limb(STEEL, [0, .16, 0], [bx_, h - .24, bz], .006), ball(c, bx_, h, bz, .2, .26, .2), ['cone', c, bx_, h - .27, bz, .045, .06, .045]); }
  return mesh(p, x, 0, z, parent);
}
// barrière de foule métallique (3,6 m) habillée d'une bâche : un abri
export function crowdFence(x: number, z: number, parent: THREE.Object3D, i: number) {
  const p: Part[] = [bx(STEEL, 0, 1.08, 0, 3.6, .07, .07), bx(STEEL, 0, .16, 0, 3.6, .07, .07), bx(as('fabric', PARTY[i % PARTY.length]), 0, .6, 0, 3.4, .78, .05)];
  for (let k = -1.78; k <= 1.8; k += .445) p.push(cyl(STEEL, k, .6, 0, .025, .96));
  for (const s of [-1.5, 1.5]) p.push(bx(IRON, s, .04, 0, .1, .07, .9));
  return mesh(p, x, 0, z, parent);
}
export function mortar(x: number, z: number, parent: THREE.Object3D) {
  const p: Part[] = [bx(WOOD, 0, .25, 0, 1.2, .5, .8)];
  for (let k = 0; k < 6; k++) p.push(cyl(as('plaster', PARTY[k % PARTY.length]), -.35 + (k % 3) * .35, .72, -.18 + Math.floor(k / 3) * .36, .09, .46, k < 3 ? -.18 : .18));
  return mesh(p, x, 0, z, parent);
}
export function confetti(parent: THREE.Object3D, r: (a: number, b: number) => number) {
  const p: Part[] = [];
  for (let i = 0; i < 700; i++) p.push(bx(as('plaster', PARTY[i % PARTY.length]), r(-37, 37), .022 + (i % 5) * .001, r(-37, 37), i % 7 ? .09 : .4, .004, i % 7 ? .06 : .025, 0, r(0, 6.3)));
  const m = mesh(p, 0, 0, 0, parent); m.castShadow = false; return m;
}
// horizon : immeubles éclairés autour de la place
export function skyline(parent: THREE.Object3D, bulbs: Bulbs, r: (a: number, b: number) => number) {
  const lit = new THREE.MeshBasicMaterial({ color: 0xffd58a }), pane = new THREE.BoxGeometry(1, 1, 1);
  const windows: THREE.Matrix4[] = [], m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 40; i++) {
    const side = i % 4, t = r(-55, 55), far = r(50, 66), x = side === 0 ? far : side === 1 ? -far : t, z = side === 2 ? far : side === 3 ? -far : t, w = r(6, 10), h = r(7, 22);
    mesh([bx(as('concrete', [0x2c2e45, 0x35304a, 0x24324a, 0x3a3440][i % 4]), 0, h / 2, 0, w, h, w), bx(IRON, 0, h + .2, 0, w * .9, .4, w * .9), bx(IRON, r(-1, 1), h + 1.2, r(-1, 1), .1, 2, .1)], x, 0, z, parent);
    bulbs.add(x, h + 2.3, z, 1);
    const face = side === 0 ? [-1, 0] : side === 1 ? [1, 0] : side === 2 ? [0, -1] : [0, 1];
    for (let y = 1.6; y < h - 1; y += 1.7) for (let u = -w / 2 + 1; u < w / 2 - .5; u += 1.6) if (r(0, 1) < .42)
      windows.push(m.compose(new THREE.Vector3(x + face[0] * (w / 2 + .02) + Math.abs(face[1]) * u, y, z + face[1] * (w / 2 + .02) + Math.abs(face[0]) * u), q, new THREE.Vector3(face[0] ? .04 : .7, .9, face[1] ? .04 : .7)).clone());
  }
  const set = new THREE.InstancedMesh(pane, lit, windows.length); windows.forEach((w, i) => set.setMatrixAt(i, w)); set.userData.keep = true; set.raycast = () => {}; parent.add(set);
}
export const NEWYEAR_COLORS = [0xff4a6a, 0x4ac8ff, 0xffd34a, 0x6aff8a, 0xc46aff, 0xffffff];
