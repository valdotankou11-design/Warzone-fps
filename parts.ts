// Fusion de petites pièces low-poly en une seule géométrie colorée (un seul appel de dessin par groupe)
import * as THREE from 'three';
import { G } from './world';

export type Shape = keyof typeof G;
// forme, couleur, position, taille, rotation facultative
export type Part = [Shape, number, number, number, number, number, number, number, number?, number?, number?];

export const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

export function merge(parts: Part[]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const [shape, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0] of parts) {
    const base = G[shape], g = base.index ? base.toNonIndexed() : base.clone();
    g.applyMatrix4(m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(w, h, d)));
    c.set(color);
    const a = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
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
