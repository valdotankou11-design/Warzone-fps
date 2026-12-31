// Caisses, sacs de sable, barils et conteneurs détaillés. Présentation seule : les collisions restent celles des appelants.
import * as THREE from 'three';
import { merge, limb, as, Part } from './parts';
import { worldSolid } from './vehicles';

const OLIVE = as('metal', 0x4f5a37), OLIVE2 = as('metal', 0x3c4529), PINE = as('wood', 0x9c7444), PINE2 = as('wood', 0x7b5830), IRON = as('metal', 0x3a3d40), BRASS = as('metal', 0xc9a244),
  ROPE = as('fabric', 0xc2a878), YELLOW = as('metal', 0xd9a51c), WHITE = as('metal', 0xd8d4c2), RED = as('metal', 0xb32a22), DARK = as('metal', 0x1c1e1f);
const bx = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0): Part => ['box', c, x, y, z, w, h, d, rx, ry, rz];

export function mesh(parts: Part[], x: number, y: number, z: number, parent: THREE.Object3D, turn = 0) {
  const m = new THREE.Mesh(merge(parts, false), worldSolid); m.position.set(x, y, z); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// ferrures d'angle et rivets d'une caisse w × h × d posée en 0
function corners(w: number, h: number, d: number, c = IRON): Part[] {
  const out: Part[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [.07, h - .07]) out.push(bx(c, sx * (w / 2 - .06), y, sz * d / 2, .13, .14, .025), bx(c, sx * w / 2, y, sz * (d / 2 - .06), .025, .14, .13),
    ['ball', BRASS, sx * (w / 2 - .06), y, sz * (d / 2 + .016), .016, .016, .01]);
  return out;
}
// caisse fermée : planches jointives, cadre, écharpe, poignées de corde
export function crateParts(w: number, h: number, d: number, army: boolean): Part[] {
  const wood = army ? OLIVE : PINE, frame = army ? OLIVE2 : PINE2, out: Part[] = [bx(DARK, 0, h / 2, 0, w - .09, h - .04, d - .09)];
  const n = Math.max(3, Math.round(h / .19));
  for (let i = 0; i < n; i++) { const y = (i + .5) * h / n; for (const s of [-1, 1]) out.push(bx(wood, 0, y, s * (d / 2 - .03), w - .04, h / n - .012, .045), bx(wood, s * (w / 2 - .03), y, 0, .045, h / n - .012, d - .1)); }
  const m = Math.max(3, Math.round(d / .2));
  for (let i = 0; i < m; i++) out.push(bx(wood, 0, h - .02, -d / 2 + (i + .5) * d / m, w - .04, .04, d / m - .012));
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) out.push(bx(frame, k * (w / 2 - .06), h / 2, s * d / 2, .11, h, .03), bx(frame, s * w / 2, h / 2, k * (d / 2 - .06), .03, h, .11));
    out.push(bx(frame, 0, h - .05, s * d / 2, w - .2, .09, .03), bx(frame, 0, .05, s * d / 2, w - .2, .09, .03), bx(frame, 0, h / 2, s * (d / 2 - .004), Math.hypot(w - .3, h - .18), .085, .025, 0, 0, s * Math.atan2(h - .18, w - .3)));
    out.push(limb(ROPE, [s * (w / 2 + .02), h * .68, -.16], [s * (w / 2 + .075), h * .52, -.06], .032), limb(ROPE, [s * (w / 2 + .075), h * .52, -.06], [s * (w / 2 + .075), h * .52, .06], .032), limb(ROPE, [s * (w / 2 + .075), h * .52, .06], [s * (w / 2 + .02), h * .68, .16], .032));
  }
  // marquage au pochoir
  if (army) out.push(bx(YELLOW, -.2, h * .34, d / 2 + .02, .26, .05, .004), ...[0, 1, 2, 3].map(i => bx(WHITE, .1 + i * .07, h * .34, d / 2 + .02, .045, .09, .004)));
  return [...out, ...corners(w, h, d)];
}
// poste de ravitaillement : malle ouverte, chargeurs, boîtes de cartouches, grenades et trousse (emprise 1,4 × 1 m)
export function supplyStation(x: number, z: number, parent: THREE.Object3D) {
  const w = 1.4, h = .62, d = .96, p: Part[] = [bx(DARK, 0, .06, 0, w - .1, .1, d - .1)];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) p.push(bx(OLIVE, 0, .1 + i * .19, s * (d / 2 - .035), w - .06, .175, .05), bx(OLIVE, s * (w / 2 - .035), .1 + i * .19, 0, .05, .175, d - .12));
    p.push(bx(OLIVE2, 0, h - .03, s * (d / 2 - .02), w, .07, .07), bx(OLIVE2, s * (w / 2 - .02), h - .03, 0, .07, .07, d - .1), bx(YELLOW, 0, .34, s * d / 2, w - .26, .075, .012), bx(IRON, s * .4, h - .1, d / 2 + .012, .09, .13, .025), bx(BRASS, s * .4, h - .14, d / 2 + .03, .045, .045, .02));
    p.push(limb(ROPE, [s * (w / 2 + .01), .44, -.17], [s * (w / 2 + .08), .3, -.07], .036), limb(ROPE, [s * (w / 2 + .08), .3, -.07], [s * (w / 2 + .08), .3, .07], .036), limb(ROPE, [s * (w / 2 + .08), .3, .07], [s * (w / 2 + .01), .44, .17], .036));
  }
  // couvercle rabattu vers l'arrière, doublé de sangles
  const a = -1.92, lift = (y: number, zz: number) => [h + y * Math.cos(a) - zz * Math.sin(a), -d / 2 + y * Math.sin(a) + zz * Math.cos(a)];
  const lid = (c: number, px: number, y: number, zz: number, lw: number, lh: number, ld: number) => { const [yy, z2] = lift(y, zz); p.push(bx(c, px, yy, z2, lw, lh, ld, a)); };
  lid(OLIVE, 0, .03, d / 2, w, .06, d); lid(OLIVE2, 0, -.012, d / 2, w - .14, .03, d - .14);
  for (const s of [-1, 1]) { lid(ROPE, s * .36, -.035, d / 2, .07, .015, d - .2); lid(IRON, s * .62, .065, d / 2, .08, .012, d); }
  lid(WHITE, 0, -.04, d * .56, .34, .012, .24); lid(RED, 0, -.048, d * .56, .18, .006, .055); lid(RED, 0, -.049, d * .56, .055, .006, .18);
  // contenu : rangée de chargeurs courbes, boîtes de munitions, grenades, trousse
  for (let i = 0; i < 5; i++) { const mx = -.56 + i * .1; p.push(bx(DARK, mx, h - .1, -.2, .055, .22, .1, .12), bx(DARK, mx, h + .02, -.17, .055, .08, .095, .32), bx(BRASS, mx, h + .065, -.155, .025, .02, .06, .32)); }
  for (const [px, pz, py] of [[.12, -.22, 0], [.42, -.22, 0], [.28, -.21, .13]] as const) p.push(bx(OLIVE2, px, h - .1 + py, pz, .27, .13, .2), bx(YELLOW, px, h - .1 + py, pz + .102, .17, .03, .004), limb(IRON, [px - .07, h - .02 + py, pz], [px + .07, h - .02 + py, pz], .02));
  for (let i = 0; i < 4; i++) { const gx = -.5 + i * .13, gz = .2 + (i % 2) * .04; p.push(['ball', as('metal', 0x39412a), gx, h - .04, gz, .058, .075, .058], ['cyl', IRON, gx, h + .045, gz, .024, .035, .024], bx(IRON, gx + .03, h + .03, gz, .012, .09, .02, 0, 0, -.35), ['ring', BRASS, gx - .024, h + .065, gz, .02, .02, .02, 0, Math.PI / 2, 0]); }
  p.push(bx(WHITE, .34, h - .07, .22, .36, .16, .28), bx(RED, .34, h + .013, .22, .17, .006, .05), bx(RED, .34, h + .014, .22, .05, .006, .17), bx(IRON, .34, h - .04, .365, .09, .03, .014));
  // douilles et cartouches tombées au pied
  for (let i = 0; i < 9; i++) p.push(['cyl', BRASS, -.6 + i * .14 + (i % 3) * .03, .014, d / 2 + .1 + (i % 4) * .05, .012, .065, .012, 0, i * 1.3, Math.PI / 2]);
  return mesh([...p, ...corners(w, h, d)], x, 0, z, parent);
}
// sac de sable : un sac bombé et sa couture ; rangées décalées formant un muret de longueur len
export function sandbagWall(len: number, rows: number, alongZ = false): Part[] {
  const out: Part[] = [], n = Math.max(2, Math.round(len / .78));
  for (let row = 0; row < rows; row++) {
    const count = n - row % 2, step = len / n;
    for (let i = 0; i < count; i++) {
      const t = -len / 2 + step * (i + .5) + (row % 2) * step / 2, j = Math.sin(i * 12.9 + row * 78.2), y = .17 + row * .3, tone = as('fabric', [0xb29a6a, 0xa38b5c, 0xbca575][(i + row) % 3]);
      out.push(['bag', tone, alongZ ? j * .03 : t, y, alongZ ? t : j * .03, step * .55, .19, .3, 0, (alongZ ? Math.PI / 2 : 0) + j * .07, j * .03]);
      out.push(['box', as('fabric', 0x6d5c3c), alongZ ? j * .03 : t, y + .165, alongZ ? t : j * .03, alongZ ? .012 : step * .8, .012, alongZ ? step * .8 : .012]);
    }
  }
  return out;
}
export function barrelParts(color: number): Part[] {
  const c = as('metal', color), out: Part[] = [['cyl', c, 0, .65, 0, .4, 1.28, .4]];
  for (const y of [.04, .42, .88, 1.27]) out.push(['ring', y === .04 || y === 1.27 ? IRON : c, 0, y, 0, .4, .4, .3, Math.PI / 2]);
  out.push(['cyl', DARK, 0, 1.292, 0, .36, .012, .36], ['cyl', IRON, .2, 1.31, .08, .07, .035, .07], ['cyl', IRON, -.18, 1.305, -.12, .04, .025, .04], bx(WHITE, 0, .65, .402, .26, .2, .004), bx(RED, 0, .65, .407, .1, .1, .004, 0, 0, Math.PI / 4));
  return out;
}
// conteneur maritime w × h × d : tôle ondulée, traverses, portes à crémones
export function containerParts(w: number, h: number, d: number, color: number): Part[] {
  const long = d >= w, L = long ? d : w, S = long ? w : d, c = as('metal', color), dim = as('metal', ((color >> 1) & 0x7f7f7f) + ((color >> 2) & 0x3f3f3f));
  const out: Part[] = [bx(c, 0, h / 2, 0, S - .1, h - .08, L - .1)];
  for (let t = -L / 2 + .22; t < L / 2 - .15; t += .26) for (const s of [-1, 1]) out.push(bx(c, s * (S / 2 - .035), h / 2, t, .07, h - .24, .13));
  for (const y of [.06, h - .06]) { for (const s of [-1, 1]) out.push(bx(dim, s * S / 2, y, 0, .1, .12, L), bx(dim, 0, y, s * L / 2, S, .12, .1)); }
  for (const s of [-1, 1]) for (const k of [-1, 1]) out.push(bx(dim, s * (S / 2 - .02), h / 2, k * (L / 2 - .02), .11, h, .11), bx(IRON, s * S / 2, h - .06, k * L / 2, .16, .15, .16), bx(IRON, s * S / 2, .07, k * L / 2, .16, .15, .16));
  for (const x of [-S * .36, -S * .13, S * .13, S * .36]) out.push(['cyl', IRON, x, h / 2, L / 2 + .03, .025, h - .2, .025], bx(IRON, x + .08, h * .45, L / 2 + .045, .16, .035, .02));
  out.push(bx(dim, 0, h / 2, L / 2, .05, h - .2, .03), bx(WHITE, S * .24, h * .74, L / 2 + .012, S * .28, .16, .006), bx(WHITE, -S * .24, h * .74, -L / 2 - .012, S * .28, .16, .006));
  return long ? out : out.map(([sh, col, x, y, z, a, b, e, rx = 0, ry = 0, rz = 0]): Part => [sh, col, z, y, x, e, b, a, rz, ry, rx]);
}
