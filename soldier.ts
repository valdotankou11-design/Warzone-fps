// Corps du soldat low-poly : tête, casque, gilet, poches, bras, mains, jambes articulées, variantes
import * as THREE from 'three';
import { merge, limb, solid, Part } from './parts';
import { gunGeometry } from './gunmodels';

const SKINS = [[0x59633f, 0x39422a, 0x2f3524], [0x8a4b32, 0x6d2a22, 0x4a2a20], [0x6b6f45, 0x4e5434, 0x3a3a26], [0x5a6068, 0x2c3138, 0x24282e]]; // uniforme, casque, gilet
const FACES = [0xc48a64, 0xa8754f, 0x8a5a3a, 0x65402b];
const BOOT = 0x1a1612, GEAR = 0x202319, GLOVE = 0x23261f, STRAP = 0x15170f, LENS = 0x1d3a46;
type Geos = { torso: THREE.BufferGeometry; extra: THREE.BufferGeometry; head: THREE.BufferGeometry; thigh: THREE.BufferGeometry; shin: THREE.BufferGeometry; arms: THREE.BufferGeometry; badge: THREE.BufferGeometry };
const cache = new Map<number, Geos>();
export const RIFLE = { pivot: 1.38 };

function geometries(type: number, variant: number): Geos {
  const key = type * 4 + variant; let g = cache.get(key); if (g) return g;
  const [uni, helmet, vest] = SKINS[type], face = FACES[(type + variant) % 4];
  const shade = (c: number) => ((c >> 1) & 0x7f7f7f) + ((c >> 2) & 0x3f3f3f); // environ 75 % de la teinte
  const torso: Part[] = [
    ['box', uni, 0, 1.27, 0, .54, .42, .3], ['box', uni, 0, 1.0, 0, .44, .2, .26], ['box', shade(uni), 0, .87, 0, .46, .12, .28],
    ['box', STRAP, 0, .92, 0, .49, .07, .31], ['box', 0x8d8a70, 0, .92, .16, .07, .05, .012],
    ['box', vest, 0, 1.2, .155, .46, .4, .07], ['box', vest, 0, 1.22, -.155, .44, .42, .07],
    ['box', vest, -.16, 1.47, .02, .09, .06, .34], ['box', vest, .16, 1.47, .02, .09, .06, .34],
    ['cyl', face, 0, 1.51, 0, .075, .09, .075], ['box', shade(uni), 0, 1.485, 0, .24, .05, .24],
    ['ball', uni, -.31, 1.39, 0, .12, .11, .14], ['ball', uni, .31, 1.39, 0, .12, .11, .14],
  ];
  // détails : poches, radio, sac, gourde (masqués de loin)
  const extra: Part[] = [];
  for (const x of [-.14, 0, .14]) extra.push(['box', GEAR, x, 1.07, .215, .12, .14, .065], ['box', STRAP, x, 1.135, .252, .122, .024, .012]);
  extra.push(['box', GEAR, -.1, 1.31, .2, .14, .1, .035], ['box', GEAR, .15, 1.33, .2, .07, .13, .045], ['cyl', STRAP, .18, 1.47, .19, .007, .18, .007]);
  extra.push(['box', GEAR, -.265, .9, 0, .08, .16, .14], ['cyl', shade(uni), .27, .9, -.06, .055, .17, .055]);
  if (variant % 2 === 0) extra.push(['box', shade(uni), 0, 1.2, -.27, .34, .38, .17], ['box', GEAR, 0, 1.1, -.37, .24, .16, .05], ['cyl', 0x4a4d33, 0, 1.43, -.27, .07, .36, .07, 0, 0, Math.PI / 2]);
  else extra.push(['box', GEAR, -.1, 1.17, -.23, .17, .3, .09], ['cyl', STEEL, .11, 1.2, -.24, .055, .3, .055], ['cyl', STRAP, .11, 1.37, -.24, .025, .06, .025]);

  const head: Part[] = [
    ['ball', face, 0, 1.64, 0, .15, .17, .15], ['box', face, 0, 1.585, .045, .19, .09, .17], ['box', face, 0, 1.63, .15, .035, .055, .04],
    ['box', 0x1c1612, -.05, 1.665, .14, .035, .016, .012], ['box', 0x1c1612, .05, 1.665, .14, .035, .016, .012],
    ['box', shade(face), 0, 1.585, .134, .07, .014, .012], ['box', face, -.152, 1.64, 0, .025, .06, .045], ['box', face, .152, 1.64, 0, .025, .06, .045],
    // casque : calotte, rebord, rails et jugulaire
    ['ball', helmet, 0, 1.745, -.012, .2, .15, .205], ['box', helmet, 0, 1.722, -.012, .37, .045, .36],
    ['box', STRAP, -.19, 1.73, 0, .016, .035, .19], ['box', STRAP, .19, 1.73, 0, .016, .035, .19],
    ['box', STRAP, -.158, 1.65, .02, .014, .12, .025], ['box', STRAP, .158, 1.65, .02, .014, .12, .025], ['box', STRAP, 0, 1.528, .1, .11, .02, .07],
  ];
  if (variant === 0) head.push(['box', STRAP, 0, 1.787, .177, .09, .06, .035], ['box', GEAR, 0, 1.828, .16, .12, .035, .05]); // fixation frontale
  if (variant === 1) head.push(['box', STRAP, 0, 1.77, .17, .33, .03, .02], ['box', LENS, -.07, 1.775, .186, .11, .055, .018], ['box', LENS, .07, 1.775, .186, .11, .055, .018]); // lunettes relevées
  if (variant === 2) head.push(['box', vest, 0, 1.585, .105, .21, .085, .09]); // cache-nez
  if (variant === 3) head.push(['box', GEAR, -.175, 1.645, 0, .055, .1, .09], ['box', GEAR, .175, 1.645, 0, .055, .1, .09], ['cyl', STRAP, -.13, 1.6, .11, .008, .13, .008, 1.2, 0, -.5]); // casque radio

  const thigh: Part[] = [['box', uni, 0, -.2, 0, .2, .42, .23], ['box', shade(uni), .0, -.22, .12, .13, .15, .035], ['box', GEAR, 0, -.12, -.12, .15, .14, .04]];
  const shin: Part[] = [
    ['box', uni, 0, -.17, 0, .17, .34, .19], ['box', STRAP, 0, -.03, .1, .16, .14, .06], ['box', shade(uni), 0, -.31, 0, .2, .07, .22],
    ['box', BOOT, 0, -.385, .0, .2, .13, .22], ['box', BOOT, 0, -.42, .09, .19, .08, .2], ['box', 0x0c0b09, 0, -.453, .04, .21, .022, .31],
  ];
  // bras posés sur l'arme (repère : pivot des épaules)
  const y = -RIFLE.pivot, hand = (x: number, yy: number, z: number): Part => ['box', GLOVE, x, yy + y, z, .085, .095, .1];
  const arms: Part[] = [
    limb(uni, [.33, 1.39 + y, 0], [.34, 1.13 + y, .07], .14), limb(uni, [.34, 1.14 + y, .06], [.13, 1.16 + y, .3], .115), hand(.1, 1.14, .33),
    limb(uni, [-.33, 1.39 + y, 0], [-.3, 1.14 + y, .26], .14), limb(uni, [-.3, 1.15 + y, .24], [.04, 1.17 + y, .62], .115), hand(.085, 1.18, .66),
    ['box', STRAP, .34, 1.14 + y, .06, .15, .1, .13], ['box', STRAP, -.3, 1.15 + y, .25, .15, .1, .13],
  ];
  // signe d'équipe : brassards et bande de casque, teintés à part
  const badge: Part[] = [['box', 0xffffff, -.385, 1.31, 0, .085, .075, .17], ['box', 0xffffff, .385, 1.31, 0, .085, .075, .17], ['box', 0xffffff, 0, 1.79, -.212, .12, .045, .02], ['box', 0xffffff, -.194, 1.775, -.02, .016, .035, .12], ['box', 0xffffff, .194, 1.775, -.02, .016, .035, .12]];
  g = { torso: merge(torso), extra: merge(extra), head: merge(head), thigh: merge(thigh), shin: merge(shin), arms: merge(arms), badge: merge(badge) };
  cache.set(key, g); return g;
}
const STEEL = 0x565d66;

export function buildSoldier(type: number, variant: number, owner: object) {
  const g = geometries(type, variant), up = new THREE.Group(), aim = new THREE.Group(), legs: THREE.Group[] = [], knees: THREE.Group[] = [];
  const badgeMat = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
  const mesh = (geo: THREE.BufferGeometry, parent: THREE.Object3D, m: THREE.Material = solid) => { const o = new THREE.Mesh(geo, m); o.userData.enemy = owner; parent.add(o); return o; };
  const root = new THREE.Group();
  for (const x of [-.135, .135]) {
    const hip = new THREE.Group(); hip.position.set(x, .86, 0); root.add(hip); legs.push(hip); mesh(g.thigh, hip);
    const knee = new THREE.Group(); knee.position.set(0, -.4, 0); hip.add(knee); knees.push(knee); mesh(g.shin, knee);
  }
  root.add(up); mesh(g.torso, up); mesh(g.head, up);
  const extra = mesh(g.extra, up), badge = mesh(g.badge, up, badgeMat);
  aim.position.set(0, RIFLE.pivot, 0); up.add(aim); mesh(g.arms, aim);
  const gunId = type === 2 ? 2 : 0;
  const gun = mesh(gunGeometry(gunId), aim); gun.position.set(.09, 1.2 - RIFLE.pivot, type === 2 ? .45 : .42); gun.rotation.y = Math.PI;
  let weapon = gunId;
  return {
    root, up, aim, legs, knees, extra,
    team(color: number) { badgeMat.color.setHex(color); },
    hold(i: number) { if (i === weapon || i < 0) return; weapon = i; gun.geometry = gunGeometry(i); gun.position.z = i === 1 ? .6 : i === 2 ? .45 : .42; },
    muzzle: () => ({ z: gun.position.z + [.68, .22, .94, .72][weapon], y: gun.position.y + .04, x: gun.position.x }),
  };
}
