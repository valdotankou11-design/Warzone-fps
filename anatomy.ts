// Anatomie des personnages : volumes construits par sections (torse, membres), tête sculptée, visage, cheveux,
// mains à doigts articulés. L'équipement (outfit.ts, soldier.ts) est posé par-dessus, segment par segment.
// Repère du buste : hanches à y ≈ 0,86, épaules à 1,40, tête à 1,66 ; le groupe est relevé de LIFT dans le modèle.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { merge, Part } from './parts';
import { KIND, Kind } from './matter';
import type { Character } from './characters';

export const LIFT = .14;        // relève le buste au-dessus des nouvelles jambes
export const HIP = 1.0;         // hauteur des hanches
export const THIGH = .46;
export const SHOULDER = { x: .232, y: 1.395 };
export const L1 = .30, L2 = .27; // bras (épaule→coude) et avant-bras (coude→poignet)

export type Sheet = Record<'torso' | 'extra' | 'head' | 'thighL' | 'thighR' | 'shin' | 'upperR' | 'upperL' | 'foreR' | 'foreL', Part[]>;
export type Body = Record<keyof Sheet, THREE.BufferGeometry>;
export const emptySheet = (): Sheet => ({ torso: [], extra: [], head: [], thighL: [], thighR: [], shin: [], upperR: [], upperL: [], foreR: [], foreL: [] });
export type Dress = { uniform: number; pants: number; skin: number; covered: boolean; bare: boolean };

// ───── peinture et assemblage ─────
// couleur au format de parts.ts : motif * 0x1000000 + teinte
function tint(g: THREE.BufferGeometry, color: number, kind: Kind) {
  const flat = g.index ? g.toNonIndexed() : g;
  const forced = Math.floor(color / 0x100000000), rest = color % 0x100000000, camo = Math.floor(rest / 0x1000000), c = new THREE.Color(rest % 0x1000000);
  const n = flat.attributes.position.count, col = new Float32Array(n * 3), cm = new Float32Array(n), mk = new Float32Array(n).fill(forced ? forced - 1 : KIND[kind]);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; cm[i] = camo; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', flat.attributes.position); out.setAttribute('normal', flat.attributes.normal);
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('camo', new THREE.BufferAttribute(cm, 1)); out.setAttribute('matk', new THREE.BufferAttribute(mk, 1));
  return out;
}
const join = (list: THREE.BufferGeometry[]) => { const g = list.length ? mergeGeometries(list)! : merge([]); g.computeBoundingSphere(); return g; };

// ───── volumes ─────
// section : [hauteur, demi-largeur, demi-profondeur, décalage avant, décalage latéral]
type Ring = [number, number, number, number?, number?];
// tube fermé passant par des sections ; « square » aplatit les flancs, « fold » froisse le tissu
function loft(rings: Ring[], seg = 18, square = 2, fold = 0) {
  const pos: number[] = [], idx: number[] = [], e = 2 / square, pw = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const top = rings[0][0] > rings[rings.length - 1][0] ? rings : [...rings].reverse();
  for (const [j, [y, rx, rz, cz = 0, cx = 0]] of top.entries()) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, k = 1 + (fold ? fold * Math.sin(a * 3 + y * 61 + j) * Math.sin(y * 37 + a * 2) : 0);
    pos.push(cx + pw(Math.sin(a)) * rx * k, y, cz + pw(Math.cos(a)) * rz * k);
  }
  for (let j = 0; j < top.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  const cap = (j: number, up: boolean) => { const [y, , , cz = 0, cx = 0] = top[j], center = pos.length / 3; pos.push(cx, y + (up ? .004 : -.004), cz); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; if (up) idx.push(center, a, b); else idx.push(center, b, a); } };
  cap(0, true); cap(top.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const blob = (x: number, y: number, z: number, rx: number, ry: number, rz: number, seg = 12, tilt = 0) => new THREE.SphereGeometry(1, seg, Math.max(6, seg - 3)).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z);
function rod(a: number[], b: number[], ra: number, rb: number, seg = 8) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, false).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(a[0], a[1], a[2]);
}
function mirror(g: THREE.BufferGeometry) {
  const out = g.clone(); for (const n of ['position', 'normal'] as const) { const a = out.attributes[n]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }
  for (const a of Object.values(out.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const t = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, t); }
  return out;
}

// ───── corps ─────
function torsoRings(c: Character): { hips: Ring[]; chest: Ring[] } {
  const b = c.build, f = c.female;
  const hips: Ring[] = [[.80, .07, .065, -.005], [.84, .15 * b, .1], [.89, (f ? .175 : .162) * b, .112], [.945, (f ? .158 : .158) * b, .108]];
  const chest: Ring[] = f
    ? [[.94, .155 * b, .106], [1.03, .128 * b, .092], [1.13, .14 * b, .1], [1.22, .158 * b, .114, .008], [1.28, .167 * b, .132, .018], [1.34, .177 * b, .116, .006], [1.42, .19 * b, .095], [1.47, .15, .08], [1.51, .058, .056]]
    : [[.94, .158 * b, .108], [1.03, .148 * b, .098], [1.13, .164 * b, .108], [1.23, .188 * b, .128, .004], [1.33, .208 * b, .128, .004], [1.42, .214 * b, .108], [1.475, .17, .088], [1.51, .072, .066]];
  return { hips, chest };
}
const neck = (c: Character) => loft([[1.475, c.female ? .048 : .062, c.female ? .048 : .06, -.008], [1.54, c.female ? .043 : .055, c.female ? .044 : .056, -.006], [1.6, c.female ? .042 : .054, c.female ? .044 : .056, -.008]], 12);
const thighRings = (c: Character): Ring[] => { const k = (c.female ? 1.02 : 1) * c.build; return [[.04, .06 * k, .066 * k], [-.02, .09 * k, .094 * k], [-.12, .085 * k, .09 * k], [-.24, .071 * k, .076 * k], [-.36, .06 * k, .064 * k], [-.44, .058, .062], [-.48, .052, .056]]; };
const SHIN: Ring[] = [[.03, .053, .056], [-.04, .058, .064, -.004], [-.13, .062, .068, -.01], [-.24, .051, .054, -.004], [-.33, .045, .048], [-.37, .054, .057], [-.41, .042, .046]];
const upperRings = (c: Character): Ring[] => { const k = (c.female ? .87 : 1) * c.build; return [[.052, .024, .026], [.028, .052 * k, .056 * k], [-.02, .066 * k, .068 * k], [-.085, .058 * k, .06 * k], [-.17, .051 * k, .054 * k], [-.26, .044 * k, .046 * k], [-L1, .045 * k, .047 * k], [-L1 - .025, .03, .032]]; };
const foreRings = (c: Character): Ring[] => { const k = (c.female ? .87 : 1) * c.build; return [[.025, .03, .032], [0, .045 * k, .047 * k], [-.065, .051 * k, .05 * k], [-.15, .042 * k, .04 * k], [-.22, .033, .031], [-L2, .031, .029]]; };

// ───── tête et visage ─────
const HEAD = { y: 1.662, z: .004, w: .097, h: .128, d: .11 };
// point de la surface de la tête dans la direction (x, y, z), « swell » l'agrandit (cheveux, barbe)
function skull(c: Character, x: number, y: number, z: number, swell = 1): [number, number, number] {
  const f = c.female, g = (dx: number, dy: number, dz: number, s: number) => Math.exp(-((x - dx) ** 2 + (y - dy) ** 2 + (z - dz) ** 2) / s);
  let px = x * HEAD.w, py = y * HEAD.h, pz = (z > 0 ? Math.pow(z, .82) : z * 1.05) * HEAD.d;
  if (y < 0) { const t = Math.pow(-y, 1.7); px *= 1 - t * (f ? .4 : .27); if (z < 0) pz *= 1 - t * .45; }
  const chin = g(0, -.84, .54, .09), eyes = g(.37, .04, .93, .05) + g(-.37, .04, .93, .05);
  pz += chin * (f ? .006 : .012) - eyes * .0095 + g(.62, -.14, .77, .06) * .003 + g(-.62, -.14, .77, .06) * .003;
  pz += Math.exp(-((y - .2) ** 2) / .008) * Math.max(0, z - .5) * (f ? .004 : .012) * (1 - Math.min(1, Math.abs(x) * 1.2));
  py -= chin * .005;
  if (!f) px += (g(.72, -.62, .3, .08) - g(-.72, -.62, .3, .08)) * .006; // angle de la mâchoire
  return [px * swell, HEAD.y + py * swell, HEAD.z + pz * swell];
}
// coque de tête, limitée aux directions retenues par « keep »
function shell(c: Character, swell: number, keep?: (x: number, y: number, z: number) => boolean, rough = 0, detail = 34) {
  const s = mergeVertices(new THREE.SphereGeometry(1, detail, Math.round(detail * .76)).deleteAttribute('uv').deleteAttribute('normal'), 1e-4);
  const p = s.attributes.position, dirs: number[][] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), noise = rough ? 1 + rough * Math.sin(x * 41 + y * 23) * Math.sin(z * 37 + x * 11) : 1;
    dirs.push([x, y, z]); p.setXYZ(i, ...skull(c, x, y, z, swell * noise));
  }
  if (keep) {
    const idx: number[] = [], src = s.index!.array;
    for (let i = 0; i < src.length; i += 3) {
      const t = [src[i], src[i + 1], src[i + 2]], m = [0, 1, 2].map(k => (dirs[t[0]][k] + dirs[t[1]][k] + dirs[t[2]][k]) / 3);
      if (keep(m[0], m[1], m[2])) idx.push(...t);
    }
    s.setIndex(idx);
  }
  s.computeVertexNormals(); return s;
}
function face(c: Character, covered: boolean): THREE.BufferGeometry[] {
  const f = c.female, skin = c.skin, out: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, col: number, kind: Kind = 'skin') => out.push(tint(g, col, kind));
  const dim = (v: number, k: number) => (Math.round((v >> 16 & 255) * k) << 16) | (Math.round((v >> 8 & 255) * k) << 8) | Math.round((v & 255) * k);
  add(shell(c, 1), skin);
  for (const s of [-1, 1]) {
    // globe, iris, paupières et sourcils
    add(blob(s * .033, 1.667, .0885, .0132, .0098, .0118), 0xe2ddd4);
    add(blob(s * .033, 1.667, .0993, .0055, .0055, .0018, 10), 0x2e1d12, 'rubber'); add(blob(s * .033, 1.667, .101, .0025, .0025, .001, 8), 0x080505, 'rubber');
    add(blob(s * .033, 1.677, .093, .016, .0034, .0082), dim(skin, .9)); add(blob(s * .033, 1.6572, .092, .014, .0024, .0072), dim(skin, .93));
    add(rod([s * .012, 1.6875, .1055], [s * .037, f ? 1.693 : 1.6895, .104], f ? .0022 : .0038, f ? .0024 : .0042, 6), c.hair, 'fabric');
    add(rod([s * .037, f ? 1.693 : 1.6895, .104], [s * .057, 1.684, .094], f ? .002 : .0038, .0012, 6), c.hair, 'fabric');
    if (f) add(rod([s * .02, 1.6722, .1015], [s * .048, 1.6718, .097], .0011, .0008, 5), 0x0c0806, 'rubber'); // cils
    // oreilles : pavillon et lobe
    add(blob(s * .0965, 1.657, -.006, .0075, .027, .017, 12, -s * .12), skin); add(blob(s * .1015, 1.659, -.004, .0042, .017, .0095, 10), dim(skin, .82));
  }
  // nez : arête, pointe et ailes
  const n = f ? .85 : 1;
  add(rod([0, 1.676, .097], [0, 1.64, .116], .0065 * n, .0095 * n, 8), skin); add(blob(0, 1.6378, .1145, .0085 * n, .0072 * n, .0082 * n), skin);
  for (const s of [-1, 1]) add(blob(s * .0085 * n, 1.6355, .108, .0062 * n, .0054 * n, .0065), skin);
  // lèvres
  const lip = f ? 0x9c4a44 : 0x8a5148, mix = ((((skin >> 16 & 255) + (lip >> 16 & 255)) >> 1) << 16) | ((((skin >> 8 & 255) + (lip >> 8 & 255)) >> 1) << 8) | (((skin & 255) + (lip & 255)) >> 1);
  add(blob(0, 1.6085, .0975, .0235, f ? .0052 : .004, .0075, 14), mix); add(blob(0, 1.599, .0965, .0195, f ? .0065 : .005, .0075, 14), mix);
  add(blob(0, 1.6037, .1025, .0215, .0011, .0028, 10), dim(mix, .5));
  if (!covered && c.beard) { // barbe : épaisseur sur la mâchoire, la bouche reste dégagée
    const col = c.beard === 'full' ? c.hair : dim(skin, .62);
    add(shell(c, c.beard === 'full' ? 1.045 : 1.012, (x, y, z) => y < -.4 + Math.abs(x) * .12 && z > -.05 && (x / .34) ** 2 + ((y + .45) / .17) ** 2 > 1, c.beard === 'full' ? .02 : 0, 64), col, 'fabric');
    if (c.beard === 'full') add(rod([-.022, 1.6165, .103], [.022, 1.6165, .103], .0038, .0038, 6), col, 'fabric');
  }
  if (!covered) out.push(...hair(c));
  return out;
}
function hair(c: Character): THREE.BufferGeometry[] {
  const col = c.hair, out: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, k = col) => out.push(tint(g, k, 'fabric'));
  // ligne des cheveux : haute sur le front, basse sur la nuque
  const line = (z: number, low: number) => { const k = Math.max(0, Math.min(1, (z + .35) / 1.1)); return low + (.66 - low) * k * k * (3 - 2 * k); };
  const cap = (swell: number, low: number, rough = 0) => add(shell(c, swell, (_x, y, z) => y > line(z, low), rough));
  if (c.style === 'buzz') cap(1.018, -.3, .006);
  if (c.style === 'short') cap(1.065, -.32, .035);
  if (c.style === 'side') { cap(1.07, -.34, .022); }
  if (c.style === 'bun') { cap(1.05, -.45, .012); add(blob(0, 1.73, -.115, .042, .04, .038)); }
  if (c.style === 'ponytail') {
    cap(1.055, -.42, .012); add(blob(0, 1.71, -.118, .026, .026, .024)); add(blob(0, 1.71, -.132, .02, .021, .018), 0x1a1a1a);
    add(rod([0, 1.71, -.135], [0, 1.64, -.175], .024, .03)); add(rod([0, 1.645, -.173], [.004, 1.51, -.155], .032, .008));
  }
  if (c.style === 'braids') {
    cap(1.035, -.45, .01);
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 9; j++) { const a = .95 + j * .29, x = i * .21 * (1 - j * .03); add(blob(...skull(c, x, Math.sin(a) * Math.sqrt(1 - x * x), Math.cos(a) * Math.sqrt(1 - x * x), 1.06), .011, .009, .014, 7)); }
    add(blob(0, 1.62, -.108, .05, .034, .034));
    for (let j = 0; j < 4; j++) add(blob(0, 1.6 - j * .03, -.128 - (j % 2) * .006, .022 - j * .002, .02, .02, 8));
  }
  if (c.style === 'bob') {
    add(shell(c, 1.12, (x, y, z) => y > (z > .35 ? .6 : Math.abs(x) > .5 || z < 0 ? -.62 : .5), .01));
    add(blob(0, 1.75, .06, .086, .026, .045));
  }
  return out;
}

// ───── mains ─────
export type HandPose = 'open' | 'relax' | 'fist' | 'grip' | 'support';
const CURL: Record<HandPose, [number, number, number]> = { open: [0, 0, 0], relax: [.2, .35, .3], fist: [1.45, 1.5, 1.2], grip: [1.05, 1.35, .95], support: [.55, .75, .6] };
const hands = new Map<string, THREE.BufferGeometry>();
// poignet à l'origine, doigts vers -y, pouce vers +z, paume vers +x (main droite) ; miroir pour la gauche
export function handGeometry(pose: HandPose, left: boolean, skin: number, glove: number | null, fingerless: boolean, thin = false) {
  const key = [pose, left, skin, glove, fingerless, thin].join(); let g = hands.get(key);
  if (!g) {
    const list: THREE.BufferGeometry[] = [], palm = glove ?? skin, kind: Kind = glove === null ? 'skin' : 'fabric', k = thin ? .9 : 1;
    const add = (geo: THREE.BufferGeometry, col: number, m: Kind = kind) => list.push(tint(geo, col, m));
    add(loft([[.012, .016 * k, .03 * k], [-.02, .017 * k, .036 * k], [-.055, .016 * k, .042 * k], [-.078, .012 * k, .04 * k]], 12, 2.8), palm);
    const tip = glove === null || fingerless ? skin : glove, tipKind: Kind = glove === null || fingerless ? 'skin' : 'fabric';
    for (let i = 0; i < 4; i++) {
      let a = 0, x = 0, y = -.074, z = (.029 - i * .0192) * k;
      const curl = CURL[pose], lengths = [.033, .025, .022], size = i === 3 ? .87 : i === 0 || i === 2 ? .97 : 1;
      for (let s = 0; s < 3; s++) {
        a += i === 0 && pose === 'grip' ? curl[s] * .45 : curl[s]; // index allongé près de la détente
        const nx = x + Math.sin(a) * lengths[s] * size, ny = y - Math.cos(a) * lengths[s] * size, r = (.0098 - s * .0011) * k;
        const col = s ? tip : palm, m: Kind = s ? tipKind : kind;
        add(rod([x, y, z], [nx, ny, z], r, r * .88, 7), col, m); add(blob(nx, ny, z, r * .9, r * .9, r * .9, 7), col, m);
        x = nx; y = ny;
      }
    }
    const bend = pose === 'open' ? 0 : pose === 'relax' ? .3 : 1;
    const t0 = [.004, -.012, .03 * k], t1 = [.012 + bend * .014, -.043, .05 * k - bend * .008], t2 = [.015 + bend * .03, -.07, .056 * k - bend * .022];
    add(rod(t0, t1, .0135 * k, .0108 * k), palm); add(rod(t1, t2, .0105 * k, .0082 * k), tip, tipKind); add(blob(t2[0], t2[1], t2[2], .0082, .0082, .0082, 7), tip, tipKind);
    g = join(list); if (left) g = mirror(g);
    hands.set(key, g);
  }
  return g;
}

// ───── pose de l'équipement sur cette anatomie ─────
type Map3 = (x: number, y: number, z: number) => [number, number, number, number, number, number]; // position, puis échelles
const place = (parts: Part[], f: Map3): Part[] => parts.map(([shape, col, x, y, z, w, h, d, ...rot]) => {
  const [px, py, pz, sx, sy, sz] = f(x, y, z);
  const round = shape === 'cyl' || shape === 'ring'; // tailles données en rayon : pas d'axe séparé
  return [shape, col, px, py, pz, w * (round ? (sx + sz) / 2 : sx), h * sy, d * (round ? (sx + sz) / 2 : sz), ...rot] as Part;
});
const TRUNK: Map3 = (x, y, z) => [x * .9, y, z * .9, .9, 1, .9];
const HEADGEAR: Map3 = (x, y, z) => [x * .735, 1.657 + (y - 1.645) * .735, z * .735 + .002, .735, .735, .735];
const THIGHS: Map3 = (x, y, z) => [x * .74, y * (THIGH / .4), z * .8, .74, THIGH / .4, .84];
const SHINS: Map3 = (x, y, z) => y > -.24 ? [x * .8, y, z * .8, .8, 1, .8] : [x * .7, y - .076, z * .8 + .004, .7, 1, .8];

export function assemble(c: Character, dress: Dress, gear: Sheet): Body {
  const { uniform, pants, skin } = dress, out = {} as Body;
  const gearOf = (parts: Part[]) => parts.length ? [merge(parts)] : [];
  const rings = torsoRings(c), arm = dress.bare ? skin : uniform;
  out.torso = join([tint(loft(rings.hips, 22, 2.5, .012), pants, 'fabric'), tint(loft(rings.chest, 22, 2.4, .014), uniform, 'fabric'), tint(neck(c), skin, 'skin'), ...gearOf(place(gear.torso, TRUNK))]);
  out.extra = join(gearOf(place(gear.extra, TRUNK)));
  out.head = join([...face(c, dress.covered), ...gearOf(place(gear.head, HEADGEAR))]);
  const thigh = loft(thighRings(c), 16, 2.1, .03), shin = loft(SHIN, 16, 2.1, .035);
  out.thighL = join([tint(thigh, pants, 'fabric'), ...gearOf(place(gear.thighL, THIGHS))]);
  out.thighR = join([tint(thigh, pants, 'fabric'), ...gearOf(place(gear.thighR, THIGHS))]);
  out.shin = join([tint(shin, pants, 'fabric'), ...gearOf(place(gear.shin, SHINS))]);
  const upper = loft(upperRings(c), 14, 2, .035), fore = loft(foreRings(c), 14, 2, .04);
  out.upperR = join([tint(upper, uniform, 'fabric'), ...gearOf(gear.upperR)]); out.upperL = join([tint(upper, uniform, 'fabric'), ...gearOf(gear.upperL)]);
  out.foreR = join([tint(fore, arm, dress.bare ? 'skin' : 'fabric'), ...gearOf(gear.foreR)]); out.foreL = join([tint(fore, arm, dress.bare ? 'skin' : 'fabric'), ...gearOf(gear.foreL)]);
  return out;
}
