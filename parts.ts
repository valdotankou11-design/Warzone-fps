// Fusion de petites pièces low-poly en une seule géométrie colorée (un seul appel de dessin par groupe)
import * as THREE from 'three';
import { G } from './world';

export type Shape = keyof typeof G;
// forme, couleur, position, taille, rotation facultative
export type Part = [Shape, number, number, number, number, number, number, number, number?, number?, number?];

export const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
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
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float camo; varying float vCamo; varying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCamo = camo; vLocal = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCamo; varying vec3 vLocal;' + PATTERN)
    .replace('#include <color_fragment>', '#include <color_fragment>\nif (vCamo > 9.5) diffuseColor.rgb *= camoColor(int(vCamo - 9.5), vLocal * 2.6);\nelse if (vCamo > .5) diffuseColor.rgb *= camoColor(int(vCamo + .5), vLocal);\ndiffuseColor.rgb *= .93 + .14 * n3(vLocal * 90.);');
};

export function merge(parts: Part[]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], camo: number[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const [shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0] of parts) {
    const base = G[shape], g = base.index ? base.toNonIndexed() : base.clone();
    g.applyMatrix4(m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(w, h, d)));
    c.set(color % 0x1000000); const k = Math.floor(color / 0x1000000);
    const a = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); camo.push(k); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('camo', new THREE.Float32BufferAttribute(camo, 1));
  out.computeBoundingSphere();
  return out;
}

// boîte allongée entre deux points (bras, avant-bras, sangles)
export function limb(color: number, a: number[], b: number[], w: number, h = w): Part {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  // rotation XYZ d'un axe +Z vers la direction voulue (roulis nul)
  const ry = Math.asin(Math.max(-1, Math.min(1, dx / len))), rx = Math.atan2(-dy, dz);
  return ['box', color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, h, len, rx, ry, 0];
}
