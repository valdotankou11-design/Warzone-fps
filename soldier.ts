// Corps du soldat low-poly : tête, casque, gilet, poches, bras, mains, jambes articulées, variantes
import * as THREE from 'three';
import { merge, limb, solid, trunk, face as features, Part } from './parts';
import { gunGeometry, GUN_SPECS } from './gunmodels';
import { weapons } from './config';
import { outfitBody, paint } from './outfit';
import { createEmoteRig } from './emoterig';
import { getEmote } from './emotes';
import type { Outfit } from './catalog';

// uniforme, casque, gilet par classe ; alliés : bleu-gris, ennemis : olive, sable et brun
const SKINS = [
  [[0x52667a, 0x33475c, 0x273646], [0x5d7488, 0x2d4054, 0x223140], [0x68798a, 0x42566a, 0x2f3f50], [0x485a70, 0x26374a, 0x1d2a38]],
  [[0x6a6a42, 0x474a2c, 0x34361f], [0x86603e, 0x5a3a28, 0x3f2a1c], [0x8a7c52, 0x5e5636, 0x454028], [0x5c5446, 0x39332a, 0x27231c]],
];
const FACES = [0xc48a64, 0xa8754f, 0x8a5a3a, 0x65402b];
const BOOT = 0x1a1612, GEAR = 0x202319, GLOVE = 0x23261f, STRAP = 0x15170f, LENS = 0x1d3a46;
type Geos = { torso: THREE.BufferGeometry; extra: THREE.BufferGeometry; head: THREE.BufferGeometry; thighL: THREE.BufferGeometry; thighR: THREE.BufferGeometry; shin: THREE.BufferGeometry; arms: THREE.BufferGeometry; armL: THREE.BufferGeometry; badge: THREE.BufferGeometry };
const cache = new Map<number, Geos>();
export const RIFLE = { pivot: 1.38 };

function geometries(type: number, variant: number, side: number): Geos {
  const key = side * 16 + type * 4 + variant; let g = cache.get(key); if (g) return g;
  const [uni, helmet, vest] = SKINS[side][type], face = FACES[(type + variant) % 4];
  const shade = (c: number) => ((c >> 1) & 0x7f7f7f) + ((c >> 2) & 0x3f3f3f); // environ 75 % de la teinte
  const torso: Part[] = [
    ['box', uni, 0, 1.27, 0, .54, .42, .3], ['box', uni, 0, 1.0, 0, .44, .2, .26], ['box', shade(uni), 0, .87, 0, .46, .12, .28],
    ['box', STRAP, 0, .92, 0, .49, .07, .31], ['box', 0x8d8a70, 0, .92, .16, .07, .05, .012],
    ['box', vest, 0, 1.2, .155, .46, .4, .07], ['box', vest, 0, 1.22, -.155, .44, .42, .07],
    ['box', vest, -.16, 1.47, .02, .09, .06, .34], ['box', vest, .16, 1.47, .02, .09, .06, .34],
    ['cyl', face, 0, 1.51, 0, .075, .09, .075], ['box', shade(uni), 0, 1.485, 0, .24, .05, .24],
    ['ball', uni, -.3, 1.385, 0, .076, .07, .092], ['ball', uni, .3, 1.385, 0, .076, .07, .092],
  ];
  // détails : poches, radio, sac, gourde (masqués de loin)
  const extra: Part[] = [];
  for (const x of [-.16, .16]) extra.push(limb(STRAP, [x, 1.49, .1], [x, 1.36, .198], .05, .018), limb(STRAP, [x, 1.49, -.1], [x, 1.36, -.198], .05, .018), ['box', 0x8d8a70, x, 1.38, .2, .05, .032, .016]);
  for (const x of [-.13, -.07, -.01, .05, .11]) extra.push(['box', STRAP, x, 1.255, .192, .045, .014, .006], ['box', STRAP, x, 1.215, .192, .045, .014, .006]);
  extra.push(['cyl', 0x4d5a3a, .16, 1.0, .19, .035, .08, .035], ['cyl', STEEL, .16, 1.05, .19, .016, .03, .016]);
  for (const x of [-.14, 0, .14]) extra.push(['box', GEAR, x, 1.07, .215, .12, .14, .065], ['box', STRAP, x, 1.135, .252, .122, .024, .012]);
  extra.push(['box', GEAR, -.1, 1.31, .2, .14, .1, .035], ['box', GEAR, .15, 1.33, .2, .07, .13, .045], ['cyl', STRAP, .18, 1.47, .19, .007, .18, .007]);
  extra.push(['box', GEAR, -.265, .9, 0, .08, .16, .14], ['cyl', shade(uni), .27, .9, -.06, .055, .17, .055]);
  if (variant % 2 === 0) extra.push(['box', shade(uni), 0, 1.2, -.27, .34, .38, .17], ['box', GEAR, 0, 1.1, -.37, .24, .16, .05], ['cyl', 0x4a4d33, 0, 1.43, -.27, .07, .36, .07, 0, 0, Math.PI / 2]);
  else extra.push(['box', GEAR, -.1, 1.17, -.23, .17, .3, .09], ['cyl', STEEL, .11, 1.2, -.24, .055, .3, .055], ['cyl', STRAP, .11, 1.37, -.24, .025, .06, .025]);

  const head: Part[] = [
    ['ball', face, 0, 1.645, -.008, .145, .165, .148], ['ball', face, 0, 1.605, .022, .114, .082, .112], ...features(face, shade(face)),
    ['ball', face, -.148, 1.64, -.005, .022, .036, .028], ['ball', face, .148, 1.64, -.005, .022, .036, .028],
    // casque : calotte, rebord, rails et jugulaire
    ['ball', helmet, 0, 1.745, -.012, .2, .15, .205], ['box', helmet, 0, 1.722, -.012, .37, .045, .36],
    ['box', STRAP, -.19, 1.73, 0, .016, .035, .19], ['box', STRAP, .19, 1.73, 0, .016, .035, .19],
    ['box', STRAP, -.158, 1.65, .02, .014, .12, .025], ['box', STRAP, .158, 1.65, .02, .014, .12, .025], ['box', STRAP, 0, 1.528, .1, .11, .02, .07],
  ];
  if (variant === 0) head.push(['box', STRAP, 0, 1.787, .177, .09, .06, .035], ['box', GEAR, 0, 1.828, .16, .12, .035, .05]); // fixation frontale
  if (variant === 1) head.push(['box', STRAP, 0, 1.77, .17, .33, .03, .02], ['box', LENS, -.07, 1.775, .186, .11, .055, .018], ['box', LENS, .07, 1.775, .186, .11, .055, .018]); // lunettes relevées
  if (variant === 2) head.push(['box', vest, 0, 1.585, .105, .21, .085, .09]); // cache-nez
  if (variant === 3) head.push(['box', GEAR, -.175, 1.645, 0, .055, .1, .09], ['box', GEAR, .175, 1.645, 0, .055, .1, .09], ['cyl', STRAP, -.13, 1.6, .11, .008, .13, .008, 1.2, 0, -.5]); // casque radio

  // silhouettes de classe
  if (type === 1) torso.push(['box', STRAP, 0, 1.24, .2, .07, .56, .02, 0, 0, .7], ['box', GEAR, -.09, 1.17, .23, .07, .1, .05], ['box', GEAR, .08, 1.31, .23, .07, .1, .05]); // cartouchière
  if (type === 2) torso.push(['box', shade(uni), 0, 1.18, -.23, .62, .66, .08, .12], ['ball', uni, -.25, 1.44, -.14, .16, .09, .16], ['ball', uni, .25, 1.44, -.14, .16, .09, .16]); // cape de camouflage
  if (type === 3) torso.push(['box', vest, -.35, 1.43, 0, .2, .09, .28], ['box', vest, .35, 1.43, 0, .2, .09, .28], ['box', vest, 0, .93, .17, .3, .2, .05], ['box', vest, 0, 1.49, -.12, .3, .12, .08]); // protections lourdes
  // camp : foulard côté ennemi, épaulières claires côté allié
  if (side) head.push(['box', 0x9a7a52, 0, 1.565, .09, .24, .09, .14], ['box', 0x9a7a52, 0, 1.5, .11, .17, .09, .05]);
  else torso.push(['box', 0xb9c7d4, -.33, 1.47, 0, .12, .035, .16], ['box', 0xb9c7d4, .33, 1.47, 0, .12, .035, .16]);

  const thigh: Part[] = [trunk(uni, 0, -.2, 0, .21, .44, .23), ['box', shade(uni), .1, -.22, 0, .06, .16, .14], ['box', STRAP, 0, -.1, 0, .215, .025, .235], ['box', shade(uni), .0, -.22, .12, .13, .15, .035], ['box', GEAR, 0, -.12, -.12, .15, .14, .04]];
  const shin: Part[] = [
    trunk(uni, 0, -.17, 0, .175, .38, .19), ['box', STRAP, 0, -.03, .1, .16, .14, .06], ['ball', GEAR, 0, -.02, .125, .07, .062, .045], ...[0, 1, 2].map((i): Part => ['box', 0x3a342a, 0, -.34 - i * .028, .113, .09, .008, .012]), ['box', shade(uni), 0, -.31, 0, .2, .07, .22],
    ['box', BOOT, 0, -.385, .0, .2, .13, .22], ['box', BOOT, 0, -.42, .09, .19, .08, .2], ['box', 0x0c0b09, 0, -.453, .04, .21, .022, .31],
  ];
  // bras posés sur l'arme (repère : pivot des épaules)
  const y = -RIFLE.pivot, hand = (x: number, yy: number, z: number): Part[] => [['ball', GLOVE, x, yy + y, z, .042, .048, .052],
    ...[0, 1, 2, 3].map((i): Part => limb(GLOVE, [x + .03, yy + y + .03 - i * .02, z + .005], [x - .04, yy + y + .024 - i * .02, z + .035], .02)), limb(GLOVE, [x + .02, yy + y + .03, z - .02], [x - .02, yy + y + .055, z + .02], .024)];
  const arms: Part[] = [
    limb(uni, [.31, 1.39 + y, 0], [.34, 1.13 + y, .07], .128), limb(uni, [.34, 1.14 + y, .06], [.13, 1.16 + y, .3], .105), ...hand(.1, 1.14, .33), ['ball', uni, .34, 1.14 + y, .06, .058, .058, .058], ['box', STRAP, .34, 1.14 + y, .06, .15, .1, .13],
  ];
  const armL: Part[] = [
    limb(uni, [-.31, 1.39 + y, 0], [-.3, 1.14 + y, .26], .128), limb(uni, [-.3, 1.15 + y, .24], [.04, 1.17 + y, .62], .105), ...hand(.085, 1.18, .66), ['ball', uni, -.3, 1.15 + y, .25, .058, .058, .058],
    ['box', STRAP, -.3, 1.15 + y, .25, .15, .1, .13],
  ];
  // signe d'équipe : brassards et bande de casque, teintés à part
  const badge: Part[] = [['box', 0xffffff, -.385, 1.31, 0, .085, .075, .17], ['box', 0xffffff, .385, 1.31, 0, .085, .075, .17], ['box', 0xffffff, 0, 1.79, -.212, .12, .045, .02], ['box', 0xffffff, -.194, 1.775, -.02, .016, .035, .12], ['box', 0xffffff, .194, 1.775, -.02, .016, .035, .12]];
  const legs = merge(thigh);
  g = { torso: merge(torso), extra: merge(extra), head: merge(head), thighL: legs, thighR: legs, shin: merge(shin), arms: merge(arms), armL: merge(armL), badge: merge(badge) };
  cache.set(key, g); return g;
}
const STEEL = 0x565d66;
// signe d'équipe d'un soldat personnalisé : brassards seuls (la coiffe varie)
let bands: THREE.BufferGeometry | undefined;
const armbands = () => bands ??= merge([['box', 0xffffff, -.385, 1.31, 0, .085, .075, .17], ['box', 0xffffff, .385, 1.31, 0, .085, .075, .17]]);

export function buildSoldier(type: number, variant: number, owner: object) {
  let side = 1; const g = geometries(type, variant, side), up = new THREE.Group(), aim = new THREE.Group(), legs: THREE.Group[] = [], knees: THREE.Group[] = [];
  const badgeMat = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
  const mesh = (geo: THREE.BufferGeometry, parent: THREE.Object3D, m: THREE.Material = solid) => { const o = new THREE.Mesh(geo, m); o.userData.enemy = owner; parent.add(o); return o; };
  const root = new THREE.Group(), parts: [THREE.Mesh, keyof Geos][] = [];
  const part = (k: keyof Geos, parent: THREE.Object3D, m?: THREE.Material) => { const o = mesh(g[k], parent, m); parts.push([o, k]); return o; };
  for (const x of [-.135, .135]) {
    const thigh = x < 0 ? 'thighL' : 'thighR';
    const hip = new THREE.Group(); hip.position.set(x, .86, 0); root.add(hip); legs.push(hip); part(thigh, hip);
    const knee = new THREE.Group(); knee.position.set(0, -.4, 0); hip.add(knee); knees.push(knee); part('shin', knee);
  }
  root.add(up); part('torso', up); const head = part('head', up);
  const extra = part('extra', up), badge = part('badge', up, badgeMat);
  aim.position.set(0, RIFLE.pivot, 0); up.add(aim); part('arms', aim);
  const armL = new THREE.Group(); armL.position.set(-.33, .01, 0); aim.add(armL); part('armL', armL).position.set(.33, -.01, 0);
  const gunId = type === 2 ? 2 : 0;
  const gun = mesh(gunGeometry(gunId), aim); gun.position.set(.09, 1.2 - RIFLE.pivot, type === 2 ? .45 : .42); gun.rotation.y = Math.PI;
  let weapon = gunId, worn: Outfit | null = null, rig: ReturnType<typeof createEmoteRig> | undefined, marked = true;
  // couleurs des bras d'émote : celles de la tenue portée
  const colors = () => !worn ? { uniform: SKINS[side][type][0], glove: GLOVE }
    : { uniform: paint(worn.uniform.finish), glove: worn.gloves.id === 'gloves.none' ? FACES[(type + variant) % 4] : paint(worn.gloves.finish) };
  const apply = () => { const set: Geos = worn ? { ...outfitBody(worn), badge: armbands() } : geometries(type, variant, side); for (const [o, k] of parts) o.geometry = set[k]; };
  return {
    root, up, aim, armL, head, legs, knees, extra,
    team(color: number) {
      badgeMat.color.setHex(color);
      const next = (color & 255) > (color >> 16 & 255) ? 0 : 1; if (next === side) return;
      side = next; if (!worn) apply();
    },
    // tenue personnalisée d'un joueur ; null : apparence standard du soldat
    dress(outfit: Outfit | null, mark = true) { if (outfit !== worn) { worn = outfit; apply(); } marked = mark; badge.visible = mark && !rig?.on; },
    // émote à l'instant t ; null : retour à la posture de combat
    emote(id: string | null, t = 0) {
      const e = getEmote(id);
      if (!e) { if (rig?.on) { rig.stop(); badge.visible = marked; } return; }
      rig ??= createEmoteRig({ root, up, aim, head, legs, knees }, mesh, badgeMat);
      rig.show(e, t, colors(), marked); badge.visible = false;
    },
    hold(i: number) { if (i === weapon || i < 0) return; weapon = i; gun.geometry = gunGeometry(i); const k = weapons[i].like; gun.position.z = k === 1 ? .6 : k === 2 ? .45 : .42; },
    armed(on: boolean) { gun.visible = on; },
    muzzle: () => ({ z: gun.position.z + -GUN_SPECS[weapon].muzzle[2] + .02, y: gun.position.y + .04, x: gun.position.x }),
  };
}
