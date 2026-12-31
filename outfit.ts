// Assemblage modulaire du soldat : chaque équipement ajoute ses pièces à l'articulation qui le porte
// (tête, buste, bras, cuisses, tibias). Il suit donc les animations sans déformation.
import * as THREE from 'three';
import { merge, limb, trunk, face as features, Part } from './parts';
import { getFinish, Outfit, SLOT_IDS } from './catalog';

export const PIVOT = 1.38; // hauteur des épaules (identique à soldier.ts)
const STRAP = 0x15170f, DARK = 0x1c1612, LENS = 0x1d3a46, CLEAR = 0x8fb8c6, STEEL = 0x565d66, METAL = 0x8d8a70, GEAR = 0x202319, RED = 0xb3231f, WHITE = 0xe8e6dc;

// couleur d'une finition ; les camouflages utilisent une nuance claire multipliée par le motif
export const paint = (finish: string) => { const f = getFinish(finish)!; return f.camo ? f.camo * 0x1000000 + 0xe8e8e8 : f.color; };
export function shade(c: number, k = .74) {
  const camo = Math.floor(c / 0x1000000), v = c % 0x1000000, s = (x: number) => Math.min(255, Math.round(x * k));
  return camo * 0x1000000 + (s(v >> 16 & 255) << 16 | s(v >> 8 & 255) << 8 | s(v & 255));
}

export type Body = { torso: THREE.BufferGeometry; extra: THREE.BufferGeometry; head: THREE.BufferGeometry; thighL: THREE.BufferGeometry; thighR: THREE.BufferGeometry; shin: THREE.BufferGeometry; arms: THREE.BufferGeometry; armL: THREE.BufferGeometry };
export type Sheet = Record<keyof Body, Part[]>;

export function outfitParts(o: Outfit, skin = 0xa8754f): Sheet {
  const out: Sheet = { torso: [], extra: [], head: [], thighL: [], thighR: [], shin: [], arms: [], armL: [] };
  const id = (s: keyof Outfit) => o[s].id.split('.')[1], col = (s: keyof Outfit) => paint(o[s].finish);
  const uni = col('uniform'), pants = col('pants'), { torso, extra, head, shin, arms, armL } = out;
  const thighs = [out.thighL, out.thighR];
  const b = (list: Part[], c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) => list.push(['box', c, x, y, z, w, h, d, rx, ry, rz]);
  const cyl = (list: Part[], c: number, x: number, y: number, z: number, r: number, h: number, rx = 0, rz = 0) => list.push(['cyl', c, x, y, z, r, h, r, rx, 0, rz]);
  const ball = (list: Part[], c: number, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0) => list.push(['ball', c, x, y, z, w, h, d, 0, 0, rz]);

  // ───── corps et uniforme ─────
  const u = id('uniform'), thick = u === 'jacket' || u === 'smock' ? .02 : 0;
  b(torso, uni, 0, 1.27, 0, .54 + thick, .42, .3 + thick); b(torso, uni, 0, 1.0, 0, .44 + thick, .2, .26 + thick); b(torso, pants, 0, .87, 0, .46, .12, .28);
  b(torso, STRAP, 0, .92, 0, .49, .07, .31); b(torso, METAL, 0, .92, .16, .07, .05, .012);
  cyl(torso, skin, 0, 1.51, 0, .075, .09); b(torso, shade(uni), 0, 1.485, 0, .24, .05, .24);
  for (const s of [-1, 1]) ball(torso, uni, s * .295, 1.385, 0, .076, .07, .092);
  if (u === 'shirt') { b(extra, shade(uni), 0, 1.22, .153, .05, .36, .01); for (let i = 0; i < 4; i++) b(extra, METAL, 0, 1.34 - i * .09, .161, .018, .018, .008); }
  if (u === 'field') for (const s of [-1, 1]) { for (const [y, z] of [[1.32, .155], [1.02, .137]]) { b(extra, shade(uni, .86), s * .14, y, z, .15, .11, .015); b(extra, shade(uni), s * .14, y + .06, z + .006, .155, .035, .015); } b(torso, shade(uni), s * .08, 1.5, .1, .09, .07, .05, 0, 0, s * .4); }
  if (u === 'jacket') { b(extra, STRAP, 0, 1.2, .162, .022, .44, .01); ball(torso, shade(uni), 0, 1.47, -.17, .19, .1, .11); for (const s of [-1, 1]) { b(torso, shade(uni), s * .22, 1.485, 0, .14, .022, .09); b(extra, shade(uni, .86), s * .17, 1.14, .163, .13, .1, .015); } }
  if (u === 'smock') { b(torso, shade(uni, .9), 0, .86, 0, .5, .2, .33); b(torso, STRAP, 0, 1.0, 0, .47, .035, .29); ball(torso, shade(uni), 0, 1.48, -.16, .2, .11, .12); for (const s of [-1, 1]) { b(extra, shade(uni, .84), s * .15, 1.28, .172, .16, .17, .025); b(extra, shade(uni), s * .15, 1.375, .18, .17, .04, .025); } }

  // ───── jambes ─────
  const p = id('pants');
  thighs.forEach((t, i) => {
    const s = i ? 1 : -1;
    t.push(trunk(pants, 0, -.2, 0, .21, .44, .23)); b(t, shade(pants, .86), s * .101, -.2, 0, .006, .4, .05);
    if (p === 'cargo') { b(t, shade(pants, .86), s * .125, -.24, 0, .055, .17, .16); b(t, shade(pants), s * .132, -.155, 0, .062, .035, .17); }
    if (p === 'tactical') { b(t, shade(pants, .86), 0, -.21, .122, .14, .17, .02); b(t, shade(pants, .86), s * .118, -.2, 0, .04, .13, .13); b(t, STRAP, 0, -.13, .135, .15, .022, .012); }
    if (p === 'reinforced') { b(t, shade(pants, .7), 0, -.22, .122, .17, .26, .025); b(t, shade(pants, .7), 0, -.2, -.122, .17, .2, .02); b(t, STRAP, 0, -.1, 0, .215, .03, .245); b(t, STRAP, 0, -.3, 0, .212, .025, .242); }
  });
  shin.push(trunk(pants, 0, -.17, 0, .175, .38, .19)); b(shin, shade(pants), 0, -.3, 0, .2, .07, .22);
  const k = id('knees'), kc = col('knees');
  if (k !== 'none') { b(shin, shade(kc), 0, -.03, .1, .16, .14, .05); b(shin, STRAP, 0, -.07, 0, .185, .025, .205); }
  if (k === 'hard' || k === 'greaves') { b(shin, kc, 0, -.025, .132, .13, .11, .035); ball(shin, kc, 0, -.02, .14, .06, .055, .035); b(shin, STRAP, 0, .025, 0, .18, .022, .2); }
  if (k === 'greaves') { b(shin, kc, 0, -.19, .108, .14, .19, .035); b(shin, shade(kc), 0, -.19, .128, .05, .18, .012); b(shin, STRAP, 0, -.2, 0, .19, .025, .212); }

  // ───── bottes ─────
  const bt = id('boots'), bc = col('boots'), sole = bt === 'desert' ? 0x5b4a30 : 0x0c0b09;
  const toe = (h = .08) => b(shin, bc, 0, -.46 + h / 2 + .012, .09, .19, h, .2);
  if (bt === 'ranger') { b(shin, bc, 0, -.385, 0, .2, .14, .22); toe(); b(shin, sole, 0, -.453, .04, .21, .022, .31); for (let i = 0; i < 3; i++) b(shin, STRAP, 0, -.345 - i * .035, .112, .1, .012, .01); }
  if (bt === 'desert') { b(shin, bc, 0, -.365, 0, .198, .18, .218); toe(.085); b(shin, sole, 0, -.45, .045, .215, .03, .32); b(shin, shade(bc), 0, -.285, 0, .205, .025, .225); b(shin, shade(bc, .6), 0, -.37, .112, .08, .12, .008); }
  if (bt === 'low') { b(shin, pants, 0, -.36, 0, .185, .06, .2); b(shin, bc, 0, -.41, 0, .192, .085, .215); toe(.07); b(shin, 0x2a2a2a, 0, -.452, .04, .208, .024, .31); b(shin, shade(bc, .6), 0, -.405, .16, .1, .02, .07); }
  if (bt === 'assault') { b(shin, bc, 0, -.355, 0, .208, .2, .232); toe(.095); b(shin, shade(bc, .7), 0, -.41, .185, .2, .07, .025); b(shin, sole, 0, -.452, .04, .225, .03, .325); b(shin, STRAP, 0, -.33, 0, .215, .028, .238); b(shin, METAL, .11, -.33, .03, .008, .03, .03); }

  // ───── bras et mains ─────
  const g = id('gloves'), gc = col('gloves'), y = -PIVOT, A = id('arms'), ac = col('arms');
  const right = { s: [.33, 1.39 + y, 0], e: [.34, 1.13 + y, .07], w: [.13, 1.16 + y, .3], h: [.1, 1.14 + y, .33] };
  const left = { s: [-.33, 1.39 + y, 0], e: [-.3, 1.14 + y, .26], w: [.04, 1.17 + y, .62], h: [.085, 1.18 + y, .66] };
  const mix = (a: number[], c: number[], t: number) => a.map((v, i) => v + (c[i] - v) * t);
  for (const [list, r, sx] of [[arms, right, 1], [armL, left, -1]] as const) {
    list.push(limb(uni, r.s, r.e, .128), limb(uni, mix(r.e, r.w, -.05), r.w, .105), limb(shade(uni), mix(r.e, r.w, .82), r.w, .11), ['ball', uni, r.e[0], r.e[1], r.e[2], .06, .06, .06]);
    const [hx, hy, hz] = r.h;
    if (g === 'none') b(list, skin, hx, hy, hz, .078, .088, .095);
    else if (g === 'fingerless') { b(list, gc, hx, hy, hz - .012, .085, .095, .07); b(list, skin, hx, hy, hz + .038, .07, .075, .034); }
    else { b(list, gc, hx, hy, hz, .085, .095, .1); list.push(limb(STRAP, mix(r.e, r.w, .93), r.w, .12)); }
    if (g === 'combat') { b(list, shade(gc, .55), hx, hy + .055, hz + .01, .07, .022, .05); list.push(limb(gc, mix(r.e, r.w, .7), mix(r.e, r.w, .93), .135)); }
    const up = mix(r.s, r.e, .45);
    if (A === 'patch') { b(list, ac, up[0] + sx * .072, up[1], up[2], .014, .085, .075); b(list, 0xe4b32b, up[0] + sx * .081, up[1], up[2], .006, .035, .035); }
    if (A === 'watch' && sx < 0) { list.push(limb(DARK, mix(r.e, r.w, .84), mix(r.e, r.w, .91), .135)); const m = mix(r.e, r.w, .875); b(list, 0x7fd6a0, m[0] - .03, m[1] + .068, m[2], .035, .012, .035); }
    if (A === 'elbow') { ball(list, ac, r.e[0] + sx * .025, r.e[1] - .01, r.e[2] - .02, .085, .09, .085); list.push(limb(STRAP, mix(r.e, r.w, .1), mix(r.e, r.w, .17), .132)); }
    if (A === 'guard') { list.push(limb(ac, mix(r.e, r.w, .16), mix(r.e, r.w, .72), .142)); for (const t of [.24, .62]) list.push(limb(STRAP, mix(r.e, r.w, t), mix(r.e, r.w, t + .06), .155)); }
  }

  // ───── gilet ─────
  const v = id('vest'), vc = col('vest');
  const pouches = (n: number, yy: number, z: number, w = .12) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w + .02); b(extra, shade(vc, .66), x, yy, z, w, .14, .065); b(extra, STRAP, x, yy + .065, z + .037, w, .024, .012); } };
  if (v === 'rig') { for (const s of [-1, 1]) { b(torso, shade(vc), s * .14, 1.33, .16, .06, .3, .02); b(torso, shade(vc), s * .14, 1.33, -.16, .06, .3, .02); b(torso, shade(vc), s * .14, 1.49, 0, .065, .03, .32); } b(torso, vc, 0, 1.08, .14, .48, .18, .05); b(torso, shade(vc), 0, 1.08, -.14, .48, .09, .03); pouches(4, 1.075, .19, .095); }
  if (v === 'light') { b(torso, vc, 0, 1.2, .155, .46, .4, .07); b(torso, vc, 0, 1.22, -.155, .44, .42, .07); for (const s of [-1, 1]) { b(torso, vc, s * .16, 1.47, .02, .09, .06, .34); b(extra, STRAP, s * .25, 1.1, 0, .012, .05, .31); } pouches(3, 1.07, .215); b(extra, shade(vc, .66), -.1, 1.31, .2, .14, .1, .035); b(extra, shade(vc, .66), .15, 1.33, .2, .07, .13, .045); cyl(extra, STRAP, .18, 1.47, .19, .007, .18); }
  if (v === 'plate') { b(torso, vc, 0, 1.22, .168, .42, .36, .09); b(torso, vc, 0, 1.23, -.168, .42, .38, .09); for (const s of [-1, 1]) { b(torso, shade(vc), s * .27, 1.11, 0, .05, .17, .34); b(torso, shade(vc), s * .155, 1.475, .0, .11, .07, .36); b(extra, STRAP, s * .155, 1.515, .02, .06, .012, .2); } for (let i = 0; i < 3; i++) b(extra, STRAP, 0, 1.18 + i * .065, .215, .38, .018, .006); pouches(3, 1.085, .235); b(extra, shade(vc, .66), 0, 1.33, .228, .2, .1, .035); b(extra, STRAP, 0, 1.43, -.22, .14, .03, .02); }
  if (v === 'heavy') { b(torso, vc, 0, 1.2, .17, .52, .46, .1); b(torso, vc, 0, 1.22, -.17, .52, .46, .1); for (const s of [-1, 1]) { b(torso, shade(vc, .9), s * .285, 1.14, 0, .06, .28, .36); b(torso, vc, s * .355, 1.45, 0, .21, .085, .29, 0, 0, -s * .18); b(extra, shade(vc), s * .37, 1.36, 0, .16, .09, .24); } cyl(torso, shade(vc), 0, 1.49, -.015, .135, .075); b(torso, vc, 0, .86, .17, .28, .2, .05); b(torso, shade(vc), 0, .97, .19, .3, .03, .02); pouches(3, 1.07, .25, .13); b(extra, shade(vc, .66), -.11, 1.34, .235, .16, .12, .03); b(extra, WHITE, .12, 1.35, .224, .1, .045, .008); }

  // ───── sac ─────
  const s0 = id('back'), sc = col('back'), bz = v === 'none' || v === 'rig' ? -.17 : v === 'heavy' ? -.225 : -.205;
  const straps = () => { for (const s of [-1, 1]) { b(torso, shade(sc), s * .135, 1.515, -.01, .055, .025, .38); b(torso, shade(sc), s * .135, 1.37, v === 'none' ? .165 : v === 'heavy' ? .232 : .222, .05, .27, .018); } };
  if (s0 === 'hydration') { straps(); b(torso, sc, 0, 1.22, bz - .035, .22, .36, .07); b(extra, shade(sc), 0, 1.34, bz - .075, .16, .06, .015); cyl(extra, DARK, .15, 1.42, bz - .01, .012, .2, 0, -.5); }
  if (s0 === 'assault') { straps(); b(torso, sc, 0, 1.21, bz - .08, .34, .4, .15); b(torso, shade(sc, .86), 0, 1.13, bz - .185, .27, .21, .06); b(extra, shade(sc), 0, 1.36, bz - .17, .28, .06, .03); for (const s of [-1, 1]) { b(extra, STRAP, s * .11, 1.21, bz - .158, .022, .4, .008); b(extra, STRAP, s * .175, 1.14, bz - .08, .012, .025, .16); } b(extra, METAL, 0, 1.235, bz - .22, .03, .03, .008); }
  if (s0 === 'medic') { straps(); b(torso, sc, 0, 1.2, bz - .085, .36, .37, .16); b(torso, shade(sc), 0, 1.395, bz - .085, .37, .045, .17); b(torso, WHITE, 0, 1.19, bz - .17, .17, .17, .012); b(torso, RED, 0, 1.19, bz - .179, .12, .04, .01); b(torso, RED, 0, 1.19, bz - .18, .04, .12, .01); for (const s of [-1, 1]) b(extra, shade(sc, .8), s * .2, 1.13, bz - .085, .05, .17, .11); }
  if (s0 === 'radio') { straps(); b(torso, sc, 0, 1.18, bz - .07, .3, .36, .13); b(torso, GEAR, 0, 1.385, bz - .07, .26, .05, .11); for (const x of [-.08, 0, .06]) cyl(extra, STEEL, x, 1.425, bz - .07, .018, .035); cyl(torso, STRAP, .11, 1.83, bz - .09, .008, .82); ball(torso, STRAP, .11, 2.25, bz - .09, .018, .018, .018); b(extra, 0x39c46a, -.08, 1.3, bz - .14, .03, .02, .008); b(extra, DARK, .05, 1.14, bz - .14, .13, .09, .01); }
  if (s0 === 'raid') { straps(); b(torso, sc, 0, 1.17, bz - .11, .42, .54, .21); for (const s of [-1, 1]) b(extra, STRAP, s * .1, 1.19, bz - .272, .028, .42, .006); b(extra, shade(sc, .6), 0, 1.38, bz - .265, .3, .03, .012); b(extra, shade(sc, .6), 0, 1.11, bz - .28, .31, .03, .012); cyl(torso, shade(sc, .75), 0, 1.5, bz - .1, .075, .46, 0, Math.PI / 2); b(torso, shade(sc, .86), 0, 1.02, bz - .24, .3, .2, .07); b(torso, shade(sc, .86), 0, 1.29, bz - .235, .28, .19, .05); for (const s of [-1, 1]) { b(torso, shade(sc, .82), s * .25, 1.1, bz - .11, .09, .27, .15); b(extra, STRAP, s * .13, 1.5, bz - .1, .03, .17, .17); b(extra, STRAP, s * .13, 1.17, bz - .221, .025, .52, .008); } }

  // ───── ceinture ─────
  const bl = id('belt'), lc = col('belt');
  if (bl === 'pouches') for (const [x, z] of [[-.17, .17], [.17, .17], [-.27, .02], [.27, .02], [-.12, -.17]]) { b(torso, lc, x, .9, z, Math.abs(x) > .25 ? .07 : .11, .13, Math.abs(x) > .25 ? .11 : .065); b(extra, STRAP, x, .965, z, Math.abs(x) > .25 ? .075 : .115, .02, Math.abs(x) > .25 ? .115 : .07); }
  if (bl === 'holster') { const t = out.thighR; b(t, lc, .135, -.17, .01, .055, .2, .12); b(t, DARK, .14, -.04, -.012, .038, .09, .055, -.3); b(t, STEEL, .14, -.06, .035, .03, .035, .09); for (const yy of [-.1, -.24]) b(t, STRAP, 0, yy, 0, .218, .028, .248); b(torso, STRAP, .235, .86, 0, .03, .14, .06); }
  if (bl === 'canteen') { cyl(torso, lc, -.18, .84, -.18, .065, .16); cyl(torso, STRAP, -.18, .935, -.18, .028, .03); b(torso, DARK, .27, .87, .03, .035, .22, .05, 0, 0, .12); b(torso, STEEL, .285, .99, .03, .03, .05, .035); cyl(torso, GEAR, .16, .89, -.18, .028, .12); }
  if (bl === 'medkit') { b(torso, lc, -.28, .86, .02, .08, .17, .15); b(torso, WHITE, -.323, .86, .02, .01, .09, .09); b(torso, RED, -.329, .86, .02, .008, .065, .022); b(torso, RED, -.33, .86, .02, .008, .022, .065); }
  if (bl === 'grenades') for (const [x, z] of [[-.2, .17], [-.1, .185], [.27, .06]]) { ball(torso, 0x3b4a28, x, .87, z, .045, .058, .045); cyl(torso, STEEL, x, .935, z, .018, .03); b(torso, lc, x, .935, z - .025, .05, .04, .02); }

  // ───── tête ─────
  ball(head, skin, 0, 1.645, -.008, .145, .165, .148); ball(head, skin, 0, 1.605, .022, .114, .082, .112); head.push(...features(skin, shade(skin)));
  const face = id('face'), fc = col('face');
  if (face !== 'balaclava') ball(head, 0x3a2a1c, 0, 1.668, -.05, .149, .118, .116); // cheveux sur la nuque
  const eyes = (z: number) => { for (const s of [-1, 1]) b(head, DARK, s * .05, 1.665, z, .035, .016, .012); };
  for (const k of [-1, 1]) ball(head, skin, k * .148, 1.64, -.005, .022, .036, .028);
  if (face === 'scarf') { b(head, fc, 0, 1.585, .105, .215, .09, .095); b(head, shade(fc, .85), 0, 1.505, .12, .15, .09, .055, -.25); cyl(head, shade(fc), 0, 1.525, 0, .105, .065); }
  if (face === 'balaclava') { ball(head, fc, 0, 1.64, -.004, .162, .18, .162); b(head, fc, 0, 1.58, .06, .2, .1, .17); b(head, skin, 0, 1.665, .156, .18, .05, .012); eyes(.165); cyl(head, fc, 0, 1.51, 0, .082, .08); }
  if (face === 'mask') { b(head, fc, 0, 1.58, .125, .19, .095, .065); b(head, shade(fc, .7), 0, 1.57, .165, .085, .055, .035); for (const s of [-1, 1]) { b(head, STRAP, s * .125, 1.6, .06, .08, .022, .15, 0, s * .5); for (let i = 0; i < 2; i++) b(head, DARK, s * .06, 1.6 - i * .03, .16, .03, .01, .008); } }
  if (face === 'gas') { b(head, fc, 0, 1.615, .12, .215, .17, .08); b(head, shade(fc), 0, 1.56, .165, .09, .07, .05); for (const s of [-1, 1]) { cyl(head, shade(fc, .6), s * .09, 1.555, .17, .048, .06, Math.PI / 2, s * .4); b(head, LENS, s * .052, 1.665, .163, .075, .055, .012); b(head, STRAP, s * .155, 1.66, .03, .02, .028, .17); } }

  const h = id('helmet'), hc = col('helmet'), covered = face === 'balaclava';
  const chin = () => { for (const s of [-1, 1]) { b(head, STRAP, s * .19, 1.73, 0, .016, .035, .19); b(head, STRAP, s * (covered ? .164 : .158), 1.65, .02, .014, .12, .025); } b(head, STRAP, 0, covered ? 1.51 : 1.52, .07, .07, .008, .04); };
  if (h === 'none' && !covered) { ball(head, 0x241a12, 0, 1.705, -.022, .158, .122, .158); b(head, 0x241a12, 0, 1.775, .07, .23, .045, .12); }
  if (h === 'standard') { ball(head, hc, 0, 1.745, -.012, .2, .15, .205); b(head, hc, 0, 1.722, -.012, .37, .045, .36); chin(); }
  if (h === 'fast' || h === 'recon') { ball(head, hc, 0, 1.752, -.012, .19, .14, .2); b(head, hc, 0, 1.73, .15, .26, .035, .075); ball(head, hc, 0, 1.71, -.075, .178, .1, .14); for (const s of [-1, 1]) { b(head, STRAP, s * .188, 1.745, -.02, .022, .03, .2); b(head, METAL, s * .195, 1.745, .04, .012, .018, .018); } b(head, STRAP, 0, 1.79, .172, .07, .045, .025); chin(); }
  if (h === 'recon') { b(head, GEAR, .212, 1.75, .06, .05, .05, .07); b(head, 0xfff1bd, .212, 1.75, .098, .03, .03, .008); b(head, shade(hc, .6), 0, 1.76, -.215, .15, .085, .045); b(head, STRAP, 0, 1.815, .165, .09, .06, .035); b(head, GEAR, 0, 1.855, .15, .12, .035, .05); b(head, shade(hc), -.09, 1.87, -.02, .07, .012, .1); }
  if (h === 'ballistic') { ball(head, hc, 0, 1.745, -.015, .218, .172, .225); b(head, hc, 0, 1.718, -.015, .4, .04, .4); b(head, shade(hc, .85), 0, 1.655, -.175, .34, .12, .07); b(head, LENS, 0, 1.855, .155, .31, .095, .018, -.65); for (const s of [-1, 1]) { cyl(head, STEEL, s * .212, 1.77, .05, .028, .03, 0, Math.PI / 2); b(head, hc, s * .178, 1.67, -.05, .045, .09, .11); } chin(); }
  if (h === 'cap') { ball(head, hc, 0, 1.752, -.005, .163, .088, .166); b(head, shade(hc, .85), 0, 1.735, .185, .2, .02, .12, .12); b(head, shade(hc), 0, 1.84, -.005, .035, .012, .035); b(head, METAL, 0, 1.775, .158, .05, .03, .008); }
  if (h === 'boonie') { cyl(head, hc, 0, 1.752, 0, .262, .018); cyl(head, hc, 0, 1.805, -.005, .158, .095); cyl(head, shade(hc, .6), 0, 1.772, -.005, .163, .022); }
  if (h === 'beret') { ball(head, hc, .045, 1.79, -.01, .205, .065, .19, -.22); cyl(head, STRAP, 0, 1.755, 0, .158, .03); b(head, 0xe4b32b, -.075, 1.79, .15, .035, .04, .012); }

  const e = id('eyes'), ec = col('eyes'), ez = face === 'gas' ? 0 : face === 'balaclava' ? .175 : .158;
  if (ez && (e === 'clear' || e === 'shades')) { const lens = e === 'clear' ? CLEAR : 0x11161b; b(head, ec, 0, 1.688, ez, .21, .012, .014); for (const s of [-1, 1]) { b(head, lens, s * .051, 1.667, ez, .085, .036, .012); b(head, ec, s * .152, 1.672, ez - .085, .012, .012, .17); } }
  if (ez && e === 'goggles') { b(head, ec, 0, 1.668, ez - .004, .25, .08, .032); b(head, LENS, 0, 1.668, ez + .018, .21, .052, .008); for (const s of [-1, 1]) b(head, STRAP, s * .162, 1.668, .02, .014, .032, .26); }
  if (e === 'nvg') { b(head, STRAP, 0, 1.83, .17, .06, .07, .04); for (const s of [-1, 1]) { cyl(head, ec, s * .045, 1.875, .2, .036, .11, Math.PI / 2 - .5); cyl(head, 0x39c46a, s * .045, 1.902, .248, .024, .008, Math.PI / 2 - .5); } }

  const c = id('comms'), cc = col('comms');
  if (c === 'earpiece') { b(head, cc, .165, 1.63, 0, .025, .05, .04); cyl(head, cc, .158, 1.555, -.025, .007, .13); b(torso, cc, .09, 1.475, .14, .03, .03, .03); }
  if (c === 'headset') { for (const s of [-1, 1]) { b(head, cc, s * .185, 1.645, -.005, .058, .11, .095); b(head, shade(cc, .6), s * .218, 1.645, -.005, .012, .07, .06); } b(head, cc, 0, 1.8, -.005, .39, .018, .03); cyl(head, STRAP, .14, 1.605, .1, .008, .14, 1.2, -.55); b(head, cc, .09, 1.575, .165, .03, .025, .025); }
  return out;
}

const cache = new Map<string, Body>();
export function outfitBody(o: Outfit, skin?: number): Body {
  const key = SLOT_IDS.map(s => o[s].id + o[s].finish).join() + skin;
  let body = cache.get(key);
  if (!body) {
    const parts = outfitParts(o, skin);
    body = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, merge(v)])) as Body;
    if (cache.size > 60) { const [first, old] = cache.entries().next().value!; Object.values(old).forEach(g => g.dispose()); cache.delete(first); }
    cache.set(key, body);
  }
  return body;
}
