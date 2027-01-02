// Formes de base plus fines que des cubes : arêtes adoucies, membres effilés, rochers irréguliers.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// boîte aux arêtes chanfreinées (44 triangles) : les normales des faces voisines se fondent sur l'arête
export function chamfer(w: number, h: number, d: number, r: number) {
  const half = [w / 2, h / 2, d / 2], c = Math.max(0, Math.min(r, half[0] * .95, half[1] * .95, half[2] * .95));
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  // sommet du coin s (signes) appartenant à la face d'axe a
  const v = (s: number[], a: number) => [0, 1, 2].map(i => s[i] * (i === a ? half[i] : half[i] - c));
  const tri = (pts: [number[], number, number][]) => {
    const [a, b, e] = pts.map(p => p[0]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    const n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
    if (n[0] * (a[0] + b[0] + e[0]) + n[1] * (a[1] + b[1] + e[1]) + n[2] * (a[2] + b[2] + e[2]) < 0) pts = [pts[0], pts[2], pts[1]];
    for (const [p, axis, sign] of pts) { pos.push(p[0], p[1], p[2]); nor.push(axis === 0 ? sign : 0, axis === 1 ? sign : 0, axis === 2 ? sign : 0); uv.push(0, 0); }
  };
  const quad = (a: [number[], number, number], b: [number[], number, number], e: [number[], number, number], f: [number[], number, number]) => { tri([a, b, e]); tri([a, e, f]); };
  const pt = (s: number[], a: number): [number[], number, number] => [v(s, a), a, s[a]];
  for (let a = 0; a < 3; a++) for (const sa of [-1, 1]) { // faces
    const b = (a + 1) % 3, e = (a + 2) % 3, at = (sb: number, se: number) => { const s = [0, 0, 0]; s[a] = sa; s[b] = sb; s[e] = se; return pt(s, a); };
    quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
  }
  if (c > 0) {
    for (let a = 0; a < 3; a++) for (const sb of [-1, 1]) for (const se of [-1, 1]) { // arêtes parallèles à l'axe a
      const b = (a + 1) % 3, e = (a + 2) % 3, at = (sa: number, face: number) => { const s = [0, 0, 0]; s[a] = sa; s[b] = sb; s[e] = se; return pt(s, face); };
      quad(at(-1, b), at(1, b), at(1, e), at(-1, e));
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri([pt([x, y, z], 0), pt([x, y, z], 1), pt([x, y, z], 2)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// membre le long de l'axe z : plus large à l'origine qu'au bout, extrémités arrondies (taille unité)
export function limbGeometry(sides = 12) {
  const pts = [[0, -.58], [.3, -.55], [.46, -.46], [.53, -.25], [.52, 0], [.45, .25], [.4, .46], [.26, .55], [0, .58]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, sides).rotateX(Math.PI / 2);
}
const rand = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// déforme une sphère selon la direction : même point, même décalage (pas de trou)
export function rugged(g: THREE.BufferGeometry, amount: number, seed = 0) {
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-4), p = m.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (rand(i + seed) - .5) * amount; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  const out = m.toNonIndexed(); out.computeVertexNormals(); out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2)); return out;
}
// cône à bord dentelé, pour les conifères et les herbes
export function ragged(segments: number) {
  const g = new THREE.ConeGeometry(1, 1, segments, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .4) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = Math.round((a / (Math.PI * 2) + 1) * segments) % segments, out = p.getY(i) < -.4 ? (k % 2 ? 1.18 : .82) : (k % 2 ? .92 : 1.08);
    p.setXYZ(i, x * out, p.getY(i) + (p.getY(i) < -.4 ? (rand(k) - .5) * .1 : 0), z * out);
  }
  g.computeVertexNormals(); return g;
}
// sac rempli : boîte aux flancs bombés et aux bouts pincés (taille unité, rayon 1)
export function bagGeometry() {
  const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position;
  const sq = (v: number, k: number) => Math.sign(v) * Math.pow(Math.abs(v), k);
  for (let i = 0; i < p.count; i++) { const x = sq(p.getX(i), .5), y = sq(p.getY(i), .72), z = sq(p.getZ(i), .6); p.setXYZ(i, x, y * (1 - .25 * Math.pow(Math.abs(x), 6)) - (y < 0 ? 0 : .06 * Math.abs(Math.sin(x * 5))), z * (1 - .18 * Math.pow(Math.abs(x), 8))); }
  g.computeVertexNormals(); return g;
}
// Géométrie construite triangle par triangle (deux faces si demandé)
function faceted(tris: number[][][], both: boolean) {
  const pos: number[] = [];
  for (const [a, b, c] of tris) { pos.push(...a, ...b, ...c); if (both) pos.push(...a, ...c, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
}
// conifère : branches séparées, de longueurs inégales, qui retombent ; le tronc se devine entre elles (rayon 1, hauteur 1)
export function conifer() {
  const tris: number[][][] = [], at = (a: number, r: number, y: number) => [Math.cos(a) * r, y, Math.sin(a) * r], TIERS = 11;
  for (let t = 0; t < TIERS; t++) {
    const k = t / TIERS, y = -.46 + k * .92, reach = (1 - k) * .92 + .12, n = Math.max(4, Math.round(9 - k * 5));
    for (let i = 0; i < n; i++) {
      const a = (i + rand(t * 19 + i * 3) * .7) / n * Math.PI * 2 + t * 2.4, r = reach * (.7 + rand(t * 37 + i * 11) * .5), w = 1.5 / n, h = y + (rand(i * 13 + t * 5) - .5) * .05;
      const root = at(a, .03, h + .1), mid = at(a, r * .55, h + .035), tip = at(a, r, h - .055 - rand(i * 7 + t) * .04);
      // chaque rameau : une arête centrale et des barbes dentelées de part et d'autre
      for (const s of [-1, 1]) {
        const in1 = at(a + s * w * .75, r * .4, h - .012), notch = at(a + s * w * .22, r * .58, h - .005), out1 = at(a + s * w * .6, r * .76, h - .05);
        const q = [[root, in1, mid], [mid, in1, notch], [mid, notch, out1], [mid, out1, tip]];
        for (const [p0, p1, p2] of q) tris.push(s < 0 ? [p0, p1, p2] : [p0, p2, p1]);
      }
    }
  }
  const top = [0, .58, 0];
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; tris.push([top, at(a + 1.25, .07, .4), at(a, .07, .4)]); }
  return faceted(tris, true);
}
// sapin : étages de branches retombantes et dentelées (même gabarit qu'un cône : rayon 1, hauteur 1)
export function pine() {
  const tris: number[][][] = [], at = (a: number, r: number, y: number) => [Math.cos(a) * r, y, Math.sin(a) * r];
  for (let t = 0; t < 7; t++) {
    const y = -.46 + t * .14, reach = 1.06 - t * .128, n = 11 - Math.floor(t / 2);
    for (let i = 0; i < n; i++) {
      const a = (i + rand(t * 17 + i) * .5 + t * .41) / n * Math.PI * 2, r = reach * (.82 + rand(t * 31 + i * 7) * .36), w = 2.2 / n, droop = y - .045 - rand(i * 5 + t) * .03;
      const root = at(a, .05, y + .13), ridge = at(a, r * .6, y + .03), tip = at(a, r, droop), left = at(a - w, r * .66, droop - .012), right = at(a + w, r * .66, droop - .012);
      tris.push([root, ridge, left], [left, ridge, tip], [root, right, ridge], [right, tip, ridge]);
    }
  }
  const top = [0, .56, 0];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = (i + 1) / 9 * Math.PI * 2; tris.push([top, at(b, .17, .34), at(a, .17, .34)], [at(a, .2, -.42), at(b, .05, .4), at(b, .2, -.42)]); }
  return faceted(tris, true);
}
// montagne : arêtes, ravines et sommet brisé ; « snow » ne garde que la calotte, au bord irrégulier
export function peak(snow = false) {
  const A = 44, H = 12, tris: number[][][] = [];
  const at = (i: number, j: number) => {
    const u = j / H, k = i % A, a = k / A * Math.PI * 2;
    const ridge = .2 * Math.abs(Math.sin(a * 3 + 1.3)) + .11 * Math.sin(a * 7 + u * 5) + (rand(k * 13 + j * 101) - .5) * .17;
    const r = (1 - u) * (1 + ridge) * (snow ? 1.015 : 1), y = u - .5 + (j && j < H ? (rand(k * 7 + j * 53) - .5) * .05 : 0);
    return [Math.cos(a) * r, y + (snow ? .004 : 0), Math.sin(a) * r];
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < A; i++) {
    if (snow && j / H < .6 + (rand(i * 3 + 7) - .5) * .22 + .06 * Math.sin(i * .9)) continue;
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    tris.push([a, c, b]); if (j < H - 1) tris.push([a, d, c]);
  }
  return faceted(tris, false);
}
// touffe d'herbe : brins fins et courbés (rayon 1, hauteur 1)
export function tuftGeometry() {
  const tris: number[][][] = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), base = rand(i) * .55, lean = .35 + rand(i + 9) * .75, h = .55 + rand(i + 21) * .45, w = .13;
    const x = c * base, z = s * base, p = (k: number, y: number, side: number) => [x + c * k - s * side, y - .5, z + s * k + c * side];
    const l = p(0, 0, -w), r = p(0, 0, w), ml = p(lean * .35, h * .65, -w * .55), mr = p(lean * .35, h * .65, w * .55), tip = p(lean, h, 0);
    tris.push([l, r, mr], [l, mr, ml], [ml, mr, tip]);
  }
  return faceted(tris, true);
}
// falaise : parois verticales entaillées, corniches et sommet plat ; « strata » ne garde que les couches sombres
export function mesa(strata = false) {
  const A = 36, tris: number[][][] = [];
  const levels = [[-.5, 1.32], [-.34, 1.08], [-.26, .96], [-.07, .94], [-.04, .86], [.18, .85], [.21, .78], [.44, .75], [.5, .68]];
  const at = (i: number, j: number) => {
    const k = i % A, a = k / A * Math.PI * 2, [y, r] = levels[j];
    const gully = .13 * Math.abs(Math.sin(a * 4 + .7)) + .07 * Math.sin(a * 9) + (rand(k * 11 + 3) - .5) * .12 + (rand(k * 5 + j * 41) - .5) * .06;
    const R = r * (.92 + gully) * (strata ? 1.012 : 1), top = j === levels.length - 1 ? (rand(k * 3 + 9) - .5) * .05 : 0;
    return [Math.cos(a) * R, y + top, Math.sin(a) * R];
  };
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < A; i++) {
    if (strata && j !== 2 && j !== 4 && j !== 6) continue;
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    tris.push([a, c, b], [a, d, c]);
  }
  if (!strata) for (let i = 0; i < A; i++) tris.push([[0, .5, 0], at(i + 1, levels.length - 1), at(i, levels.length - 1)]);
  return faceted(tris, false);
}
// membre habillé : le tissu plisse au coude et au genou, se resserre aux attaches et n'est jamais lisse
export function cloth() {
  const profile = [[0, -.57], [.34, -.545], [.47, -.47], [.44, -.42], [.53, -.35], [.5, -.3], [.55, -.2], [.54, -.08], [.51, .02], [.49, .12], [.46, .2], [.48, .26], [.41, .31], [.47, .36], [.37, .42], [.4, .47], [.27, .55], [0, .575]];
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const k = 1 + .07 * Math.sin(a * 3 + y * 17) * Math.sin(y * 9 + a) + .035 * Math.sin(a * 7 - y * 31);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals(); return g.rotateX(Math.PI / 2);
}
// plaque galbée (taille unité) : elle épouse l'arrondi du buste ; « back » courbe la plaque dorsale dans l'autre sens
export function curved(back = false) {
  const g = new THREE.BoxGeometry(1, 1, 1, 10, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), edge = x * x; p.setZ(i, p.getZ(i) + (back ? 1 : -1) * edge * 2.2); if (p.getY(i) > 0 && Math.abs(x) > .42) p.setY(i, .34); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
// calotte de casque ou de coiffe (rayons 1) : découpée haut devant pour dégager les yeux, plus bas sur les côtés et la nuque
export function dome() {
  const A = 36, H = 9, pos: number[] = [], idx: number[] = [];
  // hauteur du bord selon la direction : front, côtés (oreilles), nuque
  const rim = (a: number) => { const front = Math.max(0, Math.cos(a)), back = Math.max(0, -Math.cos(a)); return -.5 + .22 * front * front - .2 * back * back; };
  for (const inner of [false, true]) {
    const base = pos.length / 3, r = inner ? .92 : 1;
    for (let j = 0; j <= H; j++) for (let i = 0; i < A; i++) {
      const a = i / A * Math.PI * 2, low = Math.asin(rim(a)), e = low + (Math.PI / 2 - low) * j / H;
      pos.push(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < A; i++) {
      const a = base + j * A + i, b = base + j * A + (i + 1) % A, c = a + A, d = b + A;
      if (inner) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  const inner = (H + 1) * A; // chant du bord
  for (let i = 0; i < A; i++) { const b = (i + 1) % A; idx.push(i, inner + i, b, b, inner + i, inner + b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = g.toNonIndexed(); out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2)); return out;
}
