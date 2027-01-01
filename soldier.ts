// Corps du soldat low-poly : tête, casque, gilet, poches, bras, mains, jambes articulées, variantes
import { thrusterParts, createFlames } from './thrustfx';
import * as THREE from 'three';
import { merge, limb, solid, Part } from './parts';
import { gunGeometry, gunMaterial } from './gunmodels';
import { assemble, emptySheet, Body, LIFT, HIP, THIGH, HandPose } from './anatomy';
import { CHARACTERS, getCharacter, Character } from './characters';
import { createArms } from './arms';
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
const BOOT = 0x1a1612, GEAR = 0x202319, GLOVE = 0x23261f, STRAP = 0x15170f, LENS = 0x1d3a46;
type Geos = Body & { badge: THREE.BufferGeometry };
const cache = new Map<number, Geos>();
export const RIFLE = { pivot: 1.38 };
// les soldats sans tenue personnalisée prennent tour à tour les six personnages
const who = (type: number, variant: number) => CHARACTERS[(type + variant * 4) % CHARACTERS.length];

function geometries(type: number, variant: number, side: number): Geos {
  const key = side * 16 + type * 4 + variant; let g = cache.get(key); if (g) return g;
  const [uni, helmet, vest] = SKINS[side][type], c = who(type, variant), face = c.skin;
  const shade = (c: number) => ((c >> 1) & 0x7f7f7f) + ((c >> 2) & 0x3f3f3f); // environ 75 % de la teinte
  const torso: Part[] = [
    ['box', STRAP, 0, .93, 0, .355, .05, .245], ['box', 0x8d8a70, 0, .93, .127, .055, .04, .012],
    ['plate', vest, 0, 1.21, .148, .41, .36, .055], ['backplate', vest, 0, 1.23, -.142, .4, .38, .055],
    ['box', vest, -.15, 1.452, 0, .065, .03, .26], ['box', vest, .15, 1.452, 0, .065, .03, .26],
    ['box', shade(uni), 0, 1.492, -.004, .15, .035, .15],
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
    // casque : calotte, rebord, rails et jugulaire
    ['dome', helmet, 0, 1.745, -.012, .2, .152, .208],
    ['box', STRAP, -.19, 1.73, 0, .016, .035, .19], ['box', STRAP, .19, 1.73, 0, .016, .035, .19],
    ['box', STRAP, -.158, 1.65, .02, .014, .12, .025], ['box', STRAP, .158, 1.65, .02, .014, .12, .025], ['box', STRAP, 0, 1.528, .1, .11, .02, .07],
  ];
  if (variant === 0) head.push(['box', STRAP, 0, 1.787, .177, .09, .06, .035], ['box', GEAR, 0, 1.828, .16, .12, .035, .05]); // fixation frontale
  if (variant === 1) head.push(['box', STRAP, 0, 1.77, .17, .33, .03, .02], ['box', LENS, -.07, 1.775, .186, .11, .055, .018], ['box', LENS, .07, 1.775, .186, .11, .055, .018]); // lunettes relevées
  if (variant === 2) head.push(['box', vest, 0, 1.585, .105, .21, .085, .09]); // cache-nez
  if (variant === 3) head.push(['box', GEAR, -.175, 1.645, 0, .055, .1, .09], ['box', GEAR, .175, 1.645, 0, .055, .1, .09], ['cyl', STRAP, -.13, 1.6, .11, .008, .13, .008, 1.2, 0, -.5]); // casque radio

  // silhouettes de classe
  if (type === 1) torso.push(['box', STRAP, 0, 1.24, .2, .07, .56, .02, 0, 0, .7], ['box', GEAR, -.09, 1.17, .23, .07, .1, .05], ['box', GEAR, .08, 1.31, .23, .07, .1, .05]); // cartouchière
  if (type === 2) torso.push(['box', shade(uni), 0, 1.18, -.23, .62, .66, .08, .12], ['ball', uni, -.2, 1.42, -.1, .1, .07, .1], ['ball', uni, .2, 1.42, -.1, .1, .07, .1]); // cape de camouflage
  if (type === 3) torso.push(['box', vest, -.28, 1.45, 0, .14, .06, .2], ['box', vest, .28, 1.45, 0, .14, .06, .2], ['box', vest, 0, .93, .17, .3, .2, .05], ['box', vest, 0, 1.49, -.12, .3, .12, .08]); // protections lourdes
  // camp : foulard côté ennemi, épaulières claires côté allié
  if (side) head.push(['box', 0x9a7a52, 0, 1.565, .09, .24, .09, .14], ['box', 0x9a7a52, 0, 1.5, .11, .17, .09, .05]);
  else torso.push(['box', 0xb9c7d4, -.22, 1.47, 0, .08, .025, .12], ['box', 0xb9c7d4, .22, 1.47, 0, .08, .025, .12]);

  const thigh: Part[] = [['box', shade(uni), .1, -.22, 0, .06, .16, .14], ['box', STRAP, 0, -.1, 0, .215, .025, .235], ['box', shade(uni), .0, -.22, .12, .13, .15, .035], ['box', GEAR, 0, -.12, -.12, .15, .14, .04]];
  const shin: Part[] = [
    ['box', STRAP, 0, -.03, .1, .16, .14, .06], ['ball', GEAR, 0, -.02, .125, .07, .062, .045], ...[0, 1, 2].map((i): Part => ['box', 0x3a342a, 0, -.34 - i * .028, .113, .09, .008, .012]), ['box', shade(uni), 0, -.29, 0, .145, .045, .155],
    ['box', BOOT, 0, -.385, .0, .2, .13, .22], ['box', BOOT, 0, -.42, .09, .19, .08, .2], ['box', 0x0c0b09, 0, -.453, .04, .21, .022, .31],
  ];
  shin.push(...thrusterParts());
  const sheet = emptySheet(); Object.assign(sheet, { torso, extra, head, thighL: thigh, thighR: thigh, shin });
  for (const [fore, up] of [[sheet.foreR, sheet.upperR], [sheet.foreL, sheet.upperL]]) {
    fore.push(['cyl', GLOVE, 0, -.258, 0, .035, .03, .035], ['cyl', shade(uni), 0, -.232, 0, .037, .025, .037]);
    up.push(['ball', GEAR, 0, -.3, -.026, .05, .06, .036]);
  }
  // signe d'équipe : bande de casque, teintée à part (les brassards sont sur les bras)
  const badge: Part[] = [['box', 0xffffff, 0, 1.737, -.155, .09, .033, .015], ['box', 0xffffff, -.143, 1.753, -.01, .012, .026, .09], ['box', 0xffffff, .143, 1.753, -.01, .012, .026, .09]];
  g = { ...assemble(c, { uniform: uni, pants: uni, skin: face, covered: false, bare: false }, sheet), badge: merge(badge) };
  cache.set(key, g); return g;
}
const STEEL = 0x565d66;
export function buildSoldier(type: number, variant: number, owner: object) {
  let side = 1; const g = geometries(type, variant, side), up = new THREE.Group(), lift = new THREE.Group(), aim = new THREE.Group(), legs: THREE.Group[] = [], knees: THREE.Group[] = [];
  const badgeMat = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
  const mesh = (geo: THREE.BufferGeometry, parent: THREE.Object3D, m: THREE.Material = solid) => { const o = new THREE.Mesh(geo, m); o.userData.enemy = owner; parent.add(o); return o; };
  const root = new THREE.Group(), body = new THREE.Group(), parts: [THREE.Mesh, keyof Geos][] = [];
  root.add(body); // « body » porte la taille et la carrure du personnage ; « root » reste libre pour les animations
  const part = (k: keyof Geos, parent: THREE.Object3D, m?: THREE.Material) => { const o = mesh(g[k], parent, m); parts.push([o, k]); return o; };
  for (const x of [-.098, .098]) {
    const hip = new THREE.Group(); hip.position.set(x, HIP, 0); hip.rotation.order = 'YXZ'; body.add(hip); legs.push(hip); part(x < 0 ? 'thighL' : 'thighR', hip);
    const knee = new THREE.Group(); knee.position.set(0, -THIGH, 0); hip.add(knee); knees.push(knee); part('shin', knee);
  }
  body.add(up); lift.position.y = LIFT; up.add(lift);
  part('torso', lift); const head = part('head', lift);
  const extra = part('extra', lift), badge = part('badge', lift, badgeMat);
  aim.position.set(0, RIFLE.pivot, 0); lift.add(aim);
  const armL = new THREE.Group(); aim.add(armL); // repère du bras de soutien : son inclinaison commande le rechargement
  const gunId = type === 2 ? 2 : 0;
  const gun = mesh(gunGeometry(gunId), aim, gunMaterial); gun.rotation.y = Math.PI; gun.scale.setScalar(.92);
  const arms = createArms(lift, aim, armL, gun, mesh, badgeMat);
  let thrown = false, ball: THREE.Mesh | undefined, flames: ReturnType<typeof createFlames> | undefined;
  let weapon = gunId, worn: Outfit | null = null, marked = true, show: ReturnType<typeof createEmoteRig> | undefined;
  let character: Character = who(type, variant);
  const shape = () => { body.scale.set(character.height, character.height, character.height); };
  const paintArms = () => {
    const set: Geos = worn ? { ...outfitBody(worn), badge: g.badge } : geometries(type, variant, side);
    const glove = !worn ? GLOVE : worn.gloves.id === 'gloves.none' ? null : paint(worn.gloves.finish);
    arms.dress(set, { skin: character.skin, glove, fingerless: worn?.gloves.id === 'gloves.fingerless', thin: character.female });
  };
  const apply = () => {
    character = worn ? getCharacter(worn.body.id) : who(type, variant); shape();
    const set: Geos = worn ? { ...outfitBody(worn), badge: emptyBadge() } : geometries(type, variant, side);
    for (const [o, k] of parts) o.geometry = set[k];
    paintArms(); arms.hold(weapon);
  };
  apply();
  // les bras suivent leurs cibles (arme ou émote) juste avant chaque affichage et chaque calcul de tir
  const world = root.updateMatrixWorld;
  root.updateMatrixWorld = function (force?: boolean) { arms.solve(); world.call(this, force); };
  return {
    root, up, aim, armL, head, legs, knees, extra, arms,
    get character() { return character; },
    team(color: number) {
      badgeMat.color.setHex(color);
      const next = (color & 255) > (color >> 16 & 255) ? 0 : 1; if (next === side) return;
      side = next; if (!worn) apply();
    },
    // tenue personnalisée d'un joueur ; null : apparence standard du soldat
    dress(outfit: Outfit | null, mark = true) { if (outfit !== worn) { worn = outfit; apply(); } marked = mark; arms.mark(mark); badge.visible = mark && !show?.on; },
    // émote à l'instant t ; null : retour à la posture de combat
    emote(id: string | null, t = 0) {
      const e = getEmote(id);
      if (!e) { if (show?.on) { show.stop(); badge.visible = marked; } return; }
      show ??= createEmoteRig({ root, up, aim, head, legs, knees, arms }, mesh);
      show.show(e, t); badge.visible = false;
    },
    hold(i: number) { if (i === weapon || i < 0) return; weapon = i; gun.geometry = gunGeometry(i); arms.hold(i); },
    armed(on: boolean) { gun.visible = on; },
    hands(pose: HandPose | null) { arms.pose(pose); },
    // lancer de grenade, p de 0 à 1 (< 0 : aucun) : armement derrière la tête, fouetté, retour
    throwing(p: number) {
      if (p < 0 || show?.on) { if (thrown) { thrown = false; arms.override(null); gun.visible = true; if (ball) ball.visible = false; } return; }
      thrown = true; gun.visible = false;
      ball ??= mesh(merge([['ball', 0x38502a, 0, 0, 0, .045, .058, .045], ['box', 0x1d211c, 0, .062, 0, .03, .025, .03]]), lift);
      const k = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t * t * (3 - 2 * t)) as [number, number, number];
      const keys = [[0, [-.16, 1.2, .24], [.2, 1.2, .24]], [.45, [-.36, 1.66, -.2], [.18, 1.42, .46]], [.67, [-.22, 1.66, .46], [.3, 1.15, .2]], [1, [-.06, 1.12, .36], [.27, 1.05, .14]]] as const;
      let i = 0; while (i < 2 && p > keys[i + 1][0]) i++;
      const t = Math.min(1, (p - keys[i][0]) / (keys[i + 1][0] - keys[i][0])), r = k([...keys[i][1]], [...keys[i + 1][1]], t), l = k([...keys[i][2]], [...keys[i + 1][2]], t);
      arms.override({ r, l, er: [-1, -.4, -.35], el: [.7, -1, -.2], pose: ['grip', 'open'] });
      ball.visible = p < .67; ball.position.set(r[0], r[1], r[2]);
    },
    // propulseurs : intensité des flammes sous les bottes, de 0 à 1
    thrust(power: number) { if (!flames && power <= 0) return; flames ??= createFlames(knees); flames(show?.on ? 0 : power); },
    muzzle: () => arms.muzzle(),
  };
}
let none: THREE.BufferGeometry | undefined;
const emptyBadge = () => none ??= new THREE.BufferGeometry();
