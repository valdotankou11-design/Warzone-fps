// Les quatre armes, partagées par la vue subjective, les soldats et l'écran d'équipement.
// Repère : canon vers -Z, +Y en haut, origine sur la poignée. Cylindre : G.cyl (rayon 1, hauteur 1).
import * as THREE from 'three';
import { merge, solid, Part } from './parts';

export type V3 = [number, number, number];
type Spec = {
  body: Part[]; mag: Part[]; action: Part[];
  muzzle: V3; sightY: number; support: V3; eject: V3; magAt: V3; // points d'accroche
};
const X = Math.PI / 2;
const METAL = 0x2b2f36, DARK = 0x16181c, STEEL = 0x565d66, WOOD = 0x8c5227, WOOD2 = 0x6e3f1d, POLY = 0x23262b, TAN = 0x8b7a55, TAN2 = 0x6f613f, BRASS = 0xc9a244, GLASS = 0x2a5f7a;
const cyl = (c: number, y: number, z: number, r: number, len: number, x = 0): Part => ['cyl', c, x, y, z, r, len, r, X];
const bx = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0): Part => ['box', c, x, y, z, w, h, d, rx];

const AK: Spec = {
  muzzle: [0, .035, -.66], sightY: .118, support: [0, -.005, -.3], eject: [.04, .045, -.06], magAt: [0, -.11, -.11],
  body: [
    bx(METAL, 0, .02, -.05, .055, .075, .3), bx(DARK, 0, .064, -.02, .046, .022, .23), bx(STEEL, .029, .035, -.04, .004, .022, .09),
    bx(WOOD, 0, .005, -.29, .064, .062, .18), bx(WOOD2, 0, .052, -.29, .045, .032, .17),
    bx(DARK, 0, .005, -.39, .066, .07, .022), bx(DARK, 0, .005, -.19, .066, .074, .022),
    cyl(STEEL, .035, -.49, .012, .2), cyl(METAL, .062, -.42, .008, .09), bx(METAL, 0, .05, -.47, .028, .04, .03),
    cyl(DARK, .035, -.625, .017, .07), bx(METAL, 0, .075, -.56, .022, .06, .022), bx(METAL, -.012, .112, -.56, .005, .024, .014), bx(METAL, .012, .112, -.56, .005, .024, .014), bx(DARK, 0, .11, -.56, .004, .018, .006),
    bx(METAL, 0, .083, -.15, .036, .02, .05), bx(DARK, -.012, .106, -.15, .011, .028, .012), bx(DARK, .012, .106, -.15, .011, .028, .012),
    bx(WOOD, 0, -.055, .055, .042, .105, .052, .32), bx(METAL, 0, -.038, -.005, .012, .008, .07), bx(METAL, 0, -.025, .012, .008, .03, .008, .35),
    bx(METAL, 0, .012, .12, .05, .055, .05), bx(WOOD, 0, -.008, .23, .046, .08, .2, .14), bx(WOOD2, 0, -.03, .32, .048, .11, .05, .14), bx(DARK, 0, -.033, .35, .05, .115, .014, .14),
  ],
  mag: [bx(METAL, 0, -.06, -.105, .036, .07, .07, -.14), bx(METAL, 0, -.12, -.12, .036, .07, .07, -.34), bx(METAL, 0, -.173, -.148, .036, .065, .068, -.56), bx(DARK, 0, -.2, -.168, .04, .016, .072, -.56)],
  action: [bx(STEEL, .042, .045, -.02, .032, .012, .012), bx(STEEL, .03, .045, -.03, .006, .02, .06)],
};
const PISTOL: Spec = {
  muzzle: [0, .058, -.2], sightY: .101, support: [-.012, -.045, .012], eject: [.025, .07, -.03], magAt: [0, -.05, .03],
  body: [
    bx(POLY, 0, .022, -.065, .036, .034, .21), bx(POLY, 0, -.045, .03, .038, .12, .058, .24), bx(DARK, 0, -.045, .062, .026, .09, .008, .24),
    bx(POLY, 0, -.014, -.045, .014, .008, .085), bx(POLY, 0, .004, -.085, .014, .042, .008), bx(DARK, 0, -.004, -.033, .007, .026, .008, .3),
    cyl(STEEL, .058, -.19, .011, .025), bx(METAL, 0, .005, -.13, .03, .012, .06),
  ],
  mag: [bx(METAL, 0, -.05, .032, .028, .12, .04, .24), bx(DARK, 0, -.112, .048, .044, .016, .064, .24)],
  action: [
    bx(METAL, 0, .06, -.065, .04, .044, .22), bx(DARK, 0, .084, -.065, .028, .008, .2), bx(STEEL, .0215, .068, -.045, .003, .018, .05),
    bx(DARK, -.011, .092, .035, .009, .018, .012), bx(DARK, .011, .092, .035, .009, .018, .012), bx(DARK, 0, .092, -.16, .006, .018, .01),
    ...[0, 1, 2, 3].map(i => bx(DARK, 0, .06, .012 + i * .009, .042, .032, .003)),
  ],
};
const SNIPER: Spec = {
  muzzle: [0, .04, -.92], sightY: .135, support: [0, -.02, -.3], eject: [.035, .05, -.04], magAt: [0, -.075, -.08],
  body: [
    bx(TAN, 0, .0, -.1, .058, .066, .42), bx(TAN2, 0, -.02, -.34, .05, .04, .14), bx(METAL, 0, .045, -.08, .042, .032, .3),
    cyl(METAL, .04, -.5, .014, .55), cyl(DARK, .04, -.83, .019, .14), bx(DARK, 0, .04, -.905, .05, .03, .025),
    cyl(DARK, .135, -.07, .027, .24), cyl(DARK, .135, -.215, .038, .07), cyl(DARK, .135, .07, .033, .055), cyl(GLASS, .135, -.252, .032, .004), cyl(GLASS, .135, .099, .026, .004),
    ['cyl', METAL, 0, .175, -.07, .014, .03, .014], bx(METAL, 0, .09, -.14, .018, .05, .028), bx(METAL, 0, .09, .0, .018, .05, .028),
    bx(TAN, 0, -.065, .065, .042, .11, .055, .35), bx(METAL, 0, -.047, -.0, .012, .008, .07), bx(DARK, 0, -.033, .012, .008, .03, .008, .35),
    bx(TAN, 0, -.012, .2, .05, .075, .2), bx(TAN, 0, -.035, .33, .05, .125, .09), bx(TAN2, 0, .04, .28, .038, .03, .14), bx(DARK, 0, -.035, .385, .054, .13, .018),
    bx(METAL, -.02, -.045, -.38, .012, .012, .16), bx(METAL, .02, -.045, -.38, .012, .012, .16),
  ],
  mag: [bx(DARK, 0, -.068, -.085, .04, .07, .085), bx(METAL, 0, -.108, -.085, .044, .012, .09)],
  action: [cyl(STEEL, .045, .075, .014, .1), bx(STEEL, .05, .045, .08, .055, .012, .012), ['ball', DARK, .082, .045, .08, .017, .017, .017]],
};
const SHOTGUN: Spec = {
  muzzle: [0, .045, -.7], sightY: .083, support: [0, -.012, -.36], eject: [.038, .035, -.06], magAt: [0, -.035, -.06],
  body: [
    bx(METAL, 0, .02, -.05, .056, .08, .24), bx(STEEL, .0295, .03, -.05, .004, .028, .08),
    cyl(METAL, .045, -.42, .019, .52), cyl(STEEL, -.008, -.38, .017, .42), bx(DARK, 0, .018, -.57, .044, .085, .022), cyl(DARK, .045, -.685, .022, .03),
    bx(BRASS, 0, .074, -.665, .007, .018, .008), bx(DARK, -.012, .074, .02, .009, .016, .02), bx(DARK, .012, .074, .02, .009, .016, .02),
    bx(POLY, 0, -.055, .075, .044, .105, .055, .38), bx(METAL, 0, -.042, .01, .012, .008, .075), bx(DARK, 0, -.028, .025, .008, .03, .008, .35),
    bx(POLY, 0, -.005, .17, .048, .07, .13, .1), bx(POLY, 0, -.03, .28, .05, .11, .12, .1), bx(DARK, 0, -.036, .345, .054, .118, .018, .1),
    ...[0, 1, 2, 3].map(i => cyl(0xa3352b, .035, -.13 + i * .033, .012, .026, -.04)),
  ],
  mag: [], // magasin tubulaire : les cartouches sont insérées une à une
  action: [bx(TAN, 0, -.012, -.34, .062, .054, .17), ...[0, 1, 2, 3, 4].map(i => bx(TAN2, 0, -.012, -.405 + i * .033, .067, .058, .01))],
};

export const GUN_SPECS = [AK, PISTOL, SNIPER, SHOTGUN];
const cache: THREE.BufferGeometry[][] = [];
const geos = (i: number) => cache[i] ??= [GUN_SPECS[i].body, GUN_SPECS[i].mag, GUN_SPECS[i].action].map(p => p.length ? merge(p) : new THREE.BufferGeometry());

export function buildGun(i: number) {
  const group = new THREE.Group(), [b, m, a] = geos(i).map(g => new THREE.Mesh(g, solid));
  group.add(b, m, a); m.visible = GUN_SPECS[i].mag.length > 0;
  return { group, mag: m, action: a, spec: GUN_SPECS[i] };
}
// arme d'un seul bloc (tenue par un soldat)
let whole: THREE.BufferGeometry[] = [];
export const gunGeometry = (i: number) => whole[i] ??= merge([...GUN_SPECS[i].body, ...GUN_SPECS[i].mag, ...GUN_SPECS[i].action]);
