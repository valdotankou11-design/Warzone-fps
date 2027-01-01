// Fusion de petites pièces low-poly en une seule géométrie colorée (un seul appel de dessin par groupe)
import * as THREE from 'three';
import { G } from './world';
import { kindOf, injectMatter, MATTER_GLSL, KIND, Kind } from './matter';
import { chamfer, limbGeometry, cloth } from './forms';

// couleur avec matière imposée (armes, accessoires)
export const as = (kind: Kind, color: number) => (KIND[kind] + 1) * 0x100000000 + color;

export type Shape = keyof typeof G;
// forme, couleur, position, taille, rotation facultative
export type Part = [Shape, number, number, number, number, number, number, number, number?, number?, number?];

export const solid = new THREE.MeshStandardMaterial({ vertexColors: true });
// Camouflages et grain du tissu calculés par le matériau : aucune texture à télécharger.
// Une couleur peut porter un motif : motif * 0x1000000 + nuance (la nuance multiplie les couleurs du motif).
const PATTERN = /* glsl */`
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 tint(int r,int g,int b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
vec3 pick(float a,float b,vec3 base,vec3 dark,vec3 light){ return a>.58?dark:(b>.62?light:base); }
vec3 camoColor(int k, vec3 p){
  if(k==1) return pick(n3(p*11.),n3(p*14.+7.),tint(85,96,58),tint(42,40,28),tint(128,112,72));
  if(k==2) return pick(n3(p*10.),n3(p*13.+3.),tint(184,154,106),tint(132,102,66),tint(214,192,148));
  if(k==3){ vec3 q=floor(p*34.)/34.; return pick(n3(q*13.),n3(q*17.+5.),tint(93,106,72),tint(40,46,34),tint(142,146,108)); }
  if(k==4){ float s=sin(p.y*48.+n3(p*9.)*9.+p.x*14.); return s>.45?tint(32,30,20):(s<-.6?tint(128,108,56):tint(90,90,48)); }
  if(k==5){ vec3 q=floor(p*30.)/30.; return pick(n3(q*12.+2.),n3(q*15.+9.),tint(119,125,130),tint(58,62,68),tint(168,174,178)); }
  return pick(n3(p*9.+4.),n3(p*19.+1.),tint(139,125,88),tint(84,86,54),tint(186,170,132));
}
`;
solid.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float camo, matk; varying float vCamo, vKind; varying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCamo = camo; vKind = matk; vLocal = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCamo, vKind; varying vec3 vLocal;' + PATTERN + MATTER_GLSL)
    .replace('#include <color_fragment>', '#include <color_fragment>\nif (vCamo > 9.5) diffuseColor.rgb *= camoColor(int(vCamo - 9.5), vLocal * 2.6);\nelse if (vCamo > .5) diffuseColor.rgb *= camoColor(int(vCamo + .5), vLocal);\ndiffuseColor.rgb *= .96 + .08 * n3(vLocal * 90.);\nif (abs(vKind - 4.) < .5 && vCamo < .5) { float a = n3(vLocal * 13.), b = n3(vLocal * 21. + 5.); diffuseColor.rgb *= a > .6 ? vec3(.72, .74, .7) : (b > .63 ? vec3(1.2, 1.17, 1.08) : vec3(1.)); }');
  injectMatter(s, 'vLocal * 1.6', 'normalize(cross(dFdx(vLocal), dFdy(vLocal)))', 'vKind', '');
};

// moins de facettes pour les pièces trop petites pour qu'on les compte
const LOW: Record<string, [number, () => THREE.BufferGeometry][]> = {
  ball: [[.035, () => new THREE.SphereGeometry(1, 7, 5)], [.11, () => new THREE.SphereGeometry(1, 10, 7)]],
  cyl: [[.035, () => new THREE.CylinderGeometry(1, 1, 1, 7)], [.12, () => new THREE.CylinderGeometry(1, 1, 1, 10)]],
  ring: [[.12, () => new THREE.TorusGeometry(1, .14, 4, 10)]],
  limb: [[.045, () => limbGeometry(6)], [.11, () => limbGeometry(8)]],
};
const units = new Map<string, THREE.BufferGeometry>();
function unit(shape: string, size: number) {
  const level = LOW[shape]?.findIndex(([max]) => size < max) ?? -1, key = level < 0 ? shape : shape + level;
  let g = units.get(key);
  if (!g) { const base = level < 0 ? G[shape] : LOW[shape][level][1](); units.set(key, g = base.index ? base.toNonIndexed() : base); }
  return g;
}
const cube = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), sleeve = cloth().toNonIndexed();
// worn : porté par un personnage (tissu, peau, métal d'arme) ; sinon décor et véhicules
export function merge(parts: Part[], worn = true) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], camo: number[] = [], mats: number[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  for (const [shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0] of parts) {
    const forced = Math.floor(color / 0x100000000), rest = color % 0x100000000, k = Math.floor(rest / 0x1000000), rgb = rest % 0x1000000;
    const kind = forced ? forced - 1 : k ? KIND.fabric : kindOf(rgb, worn);
    const small = Math.min(Math.abs(w), Math.abs(h), Math.abs(d)), soft = (kind === KIND.fabric || kind === KIND.skin) && small > .05;
    let g: THREE.BufferGeometry;
    q.setFromEuler(e.set(rx, ry, rz)); p.set(x, y, z);
    // les boîtes sont construites à leur taille : arêtes nettes pour le métal, arrondies pour le tissu
    const large = Math.max(Math.abs(w), Math.abs(h), Math.abs(d)); // plaques et calottes sont des formes à part
    if (shape === 'box' && (small < .02 || large < (worn ? .07 : .3))) g = cube.clone().applyMatrix4(m.compose(p, q, s.set(w, h, d)));
    else if (shape === 'box') g = chamfer(w, h, d, soft ? small * .34 : Math.min(.012, small * .22)).applyMatrix4(m.compose(p, q, one));
    else if (shape === 'limb' && kind === KIND.fabric && small > .07) g = sleeve.clone().applyMatrix4(m.compose(p, q, s.set(w, h, d)));
    else g = unit(shape, shape === 'limb' ? Math.min(Math.abs(w), Math.abs(h)) : large).clone().applyMatrix4(m.compose(p, q, s.set(w, h, d)));
    c.set(rgb);
    const a = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); camo.push(k); mats.push(kind); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('camo', new THREE.Float32BufferAttribute(camo, 1));
  out.setAttribute('matk', new THREE.Float32BufferAttribute(mats, 1));
  out.computeBoundingSphere();
  return out;
}

// boîte allongée entre deux points (bras, avant-bras, sangles)
export function limb(color: number, a: number[], b: number[], w: number, h = w): Part {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  // rotation XYZ d'un axe +Z vers la direction voulue (roulis nul)
  const ry = Math.asin(Math.max(-1, Math.min(1, dx / len))), rx = Math.atan2(-dy, dz);
  return ['limb', color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, h, len + Math.min(w, h) * .45, rx, ry, 0];
}

// membre vertical (cuisse, tibia, bras) : large en haut, effilé vers le bas
export const trunk = (color: number, x: number, y: number, z: number, w: number, len: number, d: number): Part => ['limb', color, x, y, z, w * 1.06, d * 1.06, len * 1.1, Math.PI / 2];
// visage : yeux, sourcils, nez, bouche et menton, posés sur une tête centrée en (0, 1.64, 0)
export function face(skin: number, dim: number): Part[] {
  const white = as('skin', 0xd9d2c4), iris = as('rubber', 0x2a1c12), brow = as('fabric', 0x1c1410);
  const out: Part[] = [['limb', skin, 0, 1.632, .15, .034, .036, .06, .35], ['ball', skin, 0, 1.618, .16, .024, .016, .018], ['ball', skin, 0, 1.566, .08, .044, .03, .044]];
  for (const s of [-1, 1]) out.push(['ball', white, s * .048, 1.657, .1385, .017, .008, .008], ['ball', iris, s * .048, 1.657, .1455, .0075, .0075, .003],
    ['box', dim, s * .049, 1.668, .143, .042, .006, .012], ['box', brow, s * .052, 1.684, .142, .052, .009, .016, 0, 0, s * .07]);
  out.push(['box', as('skin', 0x8a5245), 0, 1.581, .143, .048, .008, .01]);
  return out;
}
