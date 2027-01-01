// Ce que touche réellement une balle : le décor affiché (et non les volumes de collision), avec sa matière.
// Les triangles du décor sont rangés dans une grille au sol, construite une fois par carte : un tir ne teste
// que les cases qu'il traverse.
import * as THREE from 'three';
import { KIND } from './matter';
import type { Kind as Impact } from './fx';

const CELL = 3, HALF = 66, N = Math.ceil(HALF * 2 / CELL);
export type Index = { tri: Float32Array; kind: Uint8Array; cells: Int32Array[]; wide: Int32Array; stamp: Uint32Array; ray: number };
export type Hit = { distance: number; point: THREE.Vector3; normal: THREE.Vector3; kind: number };

const scenery = (o: THREE.Object3D): o is THREE.Mesh => {
  const m = o as THREE.Mesh;
  if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.hidden || m.userData.enemy) return false;
  const mat = m.material as THREE.Material & { isMeshStandardMaterial?: boolean; isMeshLambertMaterial?: boolean };
  return !Array.isArray(mat) && !!(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial);
};

export function buildIndex(root: THREE.Object3D, skip: (o: THREE.Object3D) => boolean = () => false): Index {
  const tri: number[] = [], kind: number[] = [], lists: number[][] = Array.from({ length: N * N }, () => []), wide: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const cell = (v: number) => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / CELL)));
  const walk = (o: THREE.Object3D) => {
    if (!o.visible || skip(o)) return;
    if (scenery(o)) {
      o.updateWorldMatrix(true, false);
      const g = o.geometry, pos = g.getAttribute('position'), per = g.getAttribute('matk'), ix = g.index, mat = o.material as THREE.Material;
      const solidKind: number = mat.userData.kind?.value ?? KIND.concrete, count = ix ? ix.count : pos.count;
      for (let i = 0; i + 2 < count; i += 3) {
        const i0 = ix ? ix.getX(i) : i, i1 = ix ? ix.getX(i + 1) : i + 1, i2 = ix ? ix.getX(i + 2) : i + 2;
        a.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
        const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
        if (x1 < -HALF || x0 > HALF || z1 < -HALF || z0 > HALF) continue; // montagnes d'arrière-plan : hors de portée
        const id = kind.length; tri.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); kind.push(per ? Math.round(per.getX(i0)) : solidKind);
        const cx0 = cell(x0), cx1 = cell(x1), cz0 = cell(z0), cz1 = cell(z1);
        if ((cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 40) wide.push(id);
        else for (let z = cz0; z <= cz1; z++) for (let x = cx0; x <= cx1; x++) lists[z * N + x].push(id);
      }
    }
    for (const child of o.children) walk(child);
  };
  walk(root);
  return { tri: new Float32Array(tri), kind: new Uint8Array(kind), cells: lists.map(l => Int32Array.from(l)), wide: Int32Array.from(wide), stamp: new Uint32Array(kind.length), ray: 0 };
}

export function castIndex(s: Index, o: THREE.Vector3, d: THREE.Vector3, far: number): Hit | null {
  const t = s.tri, pass = ++s.ray; let best = far, hit = -1;
  const test = (id: number) => { // Möller–Trumbore, sans allocation
    if (s.stamp[id] === pass) return; s.stamp[id] = pass;
    const k = id * 9, ax = t[k], ay = t[k + 1], az = t[k + 2], ux = t[k + 3] - ax, uy = t[k + 4] - ay, uz = t[k + 5] - az, vx = t[k + 6] - ax, vy = t[k + 7] - ay, vz = t[k + 8] - az;
    const px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) return;
    const inv = 1 / det, sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) return;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d.x * qx + d.y * qy + d.z * qz) * inv; if (v < 0 || u + v > 1) return;
    const at = (vx * qx + vy * qy + vz * qz) * inv; if (at > .02 && at < best) best = at, hit = id;
  };
  for (const id of s.wide) test(id);
  // parcours des cases traversées, de la plus proche à la plus lointaine
  let x = Math.floor((o.x + HALF) / CELL), z = Math.floor((o.z + HALF) / CELL);
  const sx = Math.sign(d.x), sz = Math.sign(d.z), dx = sx ? CELL / Math.abs(d.x) : Infinity, dz = sz ? CELL / Math.abs(d.z) : Infinity;
  let tx = sx ? ((x + (sx > 0 ? 1 : 0)) * CELL - HALF - o.x) / d.x : Infinity, tz = sz ? ((z + (sz > 0 ? 1 : 0)) * CELL - HALF - o.z) / d.z : Infinity, enter = 0;
  for (let i = 0; i < N * 3 && enter < best; i++) {
    if (x >= 0 && x < N && z >= 0 && z < N) for (const id of s.cells[z * N + x]) test(id);
    if (tx < tz) { enter = tx; tx += dx; x += sx; } else { enter = tz; tz += dz; z += sz; }
    if (!sx && !sz) break;
  }
  if (hit < 0) return null;
  const k = hit * 9, a = new THREE.Vector3(t[k], t[k + 1], t[k + 2]), normal = new THREE.Vector3(t[k + 3], t[k + 4], t[k + 5]).sub(a).cross(new THREE.Vector3(t[k + 6], t[k + 7], t[k + 8]).sub(a)).normalize();
  if (normal.dot(d) > 0) normal.negate();
  return { distance: best, point: o.clone().addScaledVector(d, best), normal, kind: s.kind[hit] };
}

// matière → effet d'impact ; le sol dépend de la carte (sable, terre, neige)
export function impactKind(kind: number, map: number, y: number, up: number): Impact {
  const winter = map === 4;
  if (winter && up > .7 && (y < .12 || kind === KIND.ground)) return 'snow';
  const ground: Impact = winter ? 'snow' : map === 3 ? 'dirt' : 'sand';
  return ([ 'plaster', 'concrete', 'wood', 'metal', 'fabric', ground, 'leaf', 'rock', 'flesh', 'snow', 'brick', 'rubber', 'grass', 'glass'] as Impact[])[kind] ?? 'concrete';
}
