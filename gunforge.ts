// Atelier d'armurerie : pièces découpées dans leur profil réel et matières propres aux armes
// (acier, acier chromé, aluminium, polymère, caoutchouc, poignée grainée, bois, laiton, verre).
// Repère : canon vers -Z, +Y en haut, côté droit de l'arme vers +X.
import * as THREE from 'three';

export type Mat = 'steel' | 'black' | 'chrome' | 'alu' | 'poly' | 'rubber' | 'grip' | 'wood' | 'tan' | 'brass' | 'glass' | 'olive' | 'red' | 'white';
// couleur, rugosité, métal, motif (1 : fil du bois, 2 : grain de poignée)
const MATS: Record<Mat, [number, number, number, number]> = {
  steel: [0x4a4f57, .34, .85, 0], black: [0x23262b, .46, .6, 0], chrome: [0xc3c7cc, .24, .92, 0], alu: [0x2f3338, .52, .5, 0],
  poly: [0x1d1f22, .66, .04, 0], rubber: [0x131416, .9, 0, 0], grip: [0x17181a, .84, 0, 2], wood: [0x6b3a1c, .48, 0, 1],
  tan: [0x8d7a55, .62, .06, 0], brass: [0xb8903c, .3, .9, 0], glass: [0x16445e, .06, .6, 0], olive: [0x3f4629, .62, .2, 0], red: [0x8f2c24, .5, 0, 0], white: [0xd8d8d0, .5, 0, 0],
};
export type Piece = { g: THREE.BufferGeometry; m: Mat };

export const gunMaterial = new THREE.MeshStandardMaterial({ vertexColors: true });
gunMaterial.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf; varying vec3 vSurf, vGun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vGun = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSurf, vGun;
float gh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float gn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if (vSurf.z > 1.5) diffuseColor.rgb *= .7 + .75 * step(.56, gn(vGun * 520.));
else if (vSurf.z > .5) { float v = gn(vec3(vGun.x * 60., vGun.y * 95. + gn(vGun * 9.) * 3.5, vGun.z * 7.)); diffuseColor.rgb *= .78 + .42 * v; }
else diffuseColor.rgb *= .95 + .1 * gn(vGun * 70.);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(vSurf.x + (gn(vGun * 38.) - .5) * .09, .04, 1.);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurf.y;');
};

export function forge(pieces: Piece[]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], surf: number[] = [], c = new THREE.Color();
  for (const { g, m } of pieces) {
    const [color, rough, metal, grain] = MATS[m]; c.set(color);
    const flat = g.index ? g.toNonIndexed() : g, p = flat.attributes.position.array, n = flat.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); surf.push(rough, metal, grain); }
    if (flat !== g) flat.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setAttribute('surf', new THREE.Float32BufferAttribute(surf, 3));
  out.computeBoundingSphere(); return out;
}

type Pt = number[]; // [z, y], ou [z, y, cz, cy] : courbe passant près du point de contrôle
function path<T extends THREE.Path>(s: T, pts: Pt[]) {
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) if (p.length > 2) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]);
  return s;
}
// pièce découpée dans son profil latéral, d'épaisseur w, arêtes adoucies ; « holes » : ajours traversants
export function side(m: Mat, w: number, pts: Pt[], opt: { x?: number; bevel?: number; holes?: Pt[][] } = {}): Piece {
  const shape = path(new THREE.Shape(), pts);
  for (const h of opt.holes ?? []) shape.holes.push(path(new THREE.Path(), h));
  const b = Math.min(opt.bevel ?? .004, w * .3);
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, w - b * 2), bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, steps: 1, curveSegments: 7 })
    .rotateY(-Math.PI / 2).translate(w / 2 - b + (opt.x ?? 0), 0, 0);
  return { g, m };
}
// cylindre le long du canon, de z0 (avant) à z1 ; rayons avant et arrière
export function tube(m: Mat, r: number, z0: number, z1: number, y: number, x = 0, r1 = r, sides = 14): Piece {
  return { m, g: new THREE.CylinderGeometry(r1, r, z1 - z0, sides).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2) };
}
// cylindre transversal (goupilles, tambours, boutons)
export function pin(m: Mat, r: number, len: number, x: number, y: number, z: number, sides = 10): Piece {
  return { m, g: new THREE.CylinderGeometry(r, r, len, sides).rotateZ(Math.PI / 2).translate(x, y, z) };
}
// cylindre vertical (tourelles, poussoirs)
export function post(m: Mat, r: number, len: number, x: number, y: number, z: number): Piece { return { m, g: new THREE.CylinderGeometry(r, r, len, 10).translate(x, y, z) }; }
export function block(m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0): Piece {
  return { m, g: new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z) };
}
export const ball = (m: Mat, r: number, x: number, y: number, z: number): Piece => ({ m, g: new THREE.SphereGeometry(r, 10, 8).translate(x, y, z) });
// bouche du canon : fond noir visible
export const bore = (r: number, z: number, y: number): Piece => tube('rubber', r, z - .0012, z + .002, y);
// rail à crans
export function rail(m: Mat, z0: number, z1: number, y: number, w = .022): Piece[] {
  const out = [block(m, w * .7, .006, z1 - z0, 0, y + .003, (z0 + z1) / 2)];
  for (let z = z0 + .006; z < z1 - .004; z += .0125) out.push(block(m, w, .005, .0075, 0, y + .0085, z));
  return out;
}
// stries de préhension : uniquement là où l'arme réelle en porte
export function serrations(m: Mat, x: number, y: number, z: number, h: number, count: number, step = .0085, tilt = -.22): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i < count; i++) for (const s of [-1, 1]) out.push(block(m, .0016, h, .0034, s * x, y, z + i * step, tilt));
  return out;
}
// pontet ajouré et détente courbe
export function trigger(z: number, y: number, m: Mat = 'black', squared = false): Piece[] {
  const front = squared ? [[z - .056, y], [z - .06, y - .042, z - .05, y - .02], [z + .03, y - .044], [z + .042, y - .02], [z + .04, y]]
    : [[z - .05, y], [z - .02, y - .046, z - .056, y - .046], [z + .028, y - .042], [z + .042, y, z + .044, y - .024]];
  const hole = [[z - .042, y - .006], [z + .03, y - .006], [z + .03, y - .026, z + .036, y - .016], [z + .02, y - .036], [z - .03, y - .036], [z - .045, y - .024, z - .046, y - .036]];
  return [side(m, .012, front, { bevel: .002, holes: [hole] }), side('steel', .006, [[z - .006, y], [z + .006, y], [z - .001, y - .028, z - .002, y - .016], [z - .012, y - .033], [z - .006, y - .016, z - .002, y - .024]], { bevel: .001 })];
}
// chargeur courbe : bande de profil suivant un arc, avec nervures et semelle
export function curvedMag(m: Mat, w: number, z: number, top: number, depth: number, length: number, bend: number, ribs = true): Piece[] {
  const at = (t: number, off: number): Pt => { const a = t * bend, cy = top - Math.sin(a) / bend * length, cz = z - (1 - Math.cos(a)) / bend * length; return [cz + Math.cos(a) * off, cy - Math.sin(a) * off]; };
  const band = (from: number, to: number, off0: number, off1: number) => { const front: Pt[] = [], back: Pt[] = []; for (let i = 0; i <= 9; i++) { const t = from + (to - from) * i / 9; front.push(at(t, off0)); back.push(at(t, off1)); } return [...front, ...back.reverse()]; };
  const out = [side(m, w, band(0, 1, -depth / 2, depth / 2), { bevel: .005 }), side('black', w + .006, band(.955, 1.035, -depth / 2 - .004, depth / 2 + .004), { bevel: .002 })];
  if (ribs) for (const o of [-.2, .2]) out.push(side(m, w + .0035, band(.1, .9, depth * o - .0035, depth * o + .0035), { bevel: .0012 }));
  return out;
}
