// Matières du jeu : une petite texture par matière, calculée par le code (rien à télécharger),
// plaquée sur les volumes selon trois axes. Elle module la couleur, le relief et la brillance.
import * as THREE from 'three';

export const KIND = { plaster: 0, concrete: 1, wood: 2, metal: 3, fabric: 4, ground: 5, foliage: 6, rock: 7, skin: 8, snow: 9, brick: 10, rubber: 11 } as const;
export type Kind = keyof typeof KIND;
const N = 256, COUNT = 12;

// bruit périodique : la texture se répète sans couture
const hash = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x: number, y: number, px: number, py: number, s: number) {
  const fx = x * px / N, fy = y * py / N, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const at = (k: number, l: number) => hash(k % px, l % py, s);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const fbm = (x: number, y: number, p: number, s: number) => noise(x, y, p, p, s) * .55 + noise(x, y, p * 2, p * 2, s + 1) * .3 + noise(x, y, p * 4, p * 4, s + 2) * .15;
const sat = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v;

// renvoie [teinte, relief, rugosité] autour de .5
type Paint = (x: number, y: number) => [number, number, number];
const PAINT: Record<Kind, Paint> = {
  plaster: (x, y) => { const a = fbm(x, y, 6, 1), b = noise(x, y, 64, 64, 2); return [.5 + (a - .5) * .35 + (b - .5) * .1, a * .5 + b * .5, .5]; },
  concrete: (x, y) => { const a = fbm(x, y, 4, 3), b = noise(x, y, 96, 96, 4), pore = b > .78 ? 1 : 0, joint = y % 128 < 2 || (x + (y > 127 ? 64 : 0)) % 128 < 2 ? 1 : 0;
    return [.5 + (a - .5) * .5 - pore * .14 - joint * .18, .6 - pore * .35 - joint * .5 + (a - .5) * .3, .55 + pore * .2]; },
  wood: (x, y) => { const plank = Math.floor(y / 64), o = hash(plank, 7, 3) * N, wave = fbm(x, y, 3, 11) * 26, grain = Math.sin((y + wave) * .55 + noise((x + o) % N, y, 2, 32, 5) * 7) * .5 + .5,
    fibre = noise(x, y, 8, 128, 6), gap = y % 64 < 2 ? 1 : 0;
    return [.5 + (grain - .5) * .34 + (fibre - .5) * .22 + (hash(plank, 1, 9) - .5) * .22 - gap * .3, .5 + (grain - .5) * .3 + (fibre - .5) * .2 - gap * .5, .5 - grain * .1]; },
  metal: (x, y) => { const brush = noise(x, y, 4, 128, 7), a = fbm(x, y, 5, 8), chip = sat((fbm(x, y, 10, 9) - .66) * 7), scratch = noise(x, y, 6, 96, 10) > .8 && fbm(x, y, 8, 12) > .55 ? 1 : 0;
    return [.5 + (brush - .5) * .12 + (a - .5) * .2 + chip * .24 + scratch * .14, .5 - chip * .3 - scratch * .15, .5 + (a - .5) * .5 - chip * .25 - scratch * .2]; },
  fabric: (x, y) => { const tw = ((x >> 2) + (y >> 2)) & 1, th = tw ? Math.sin((x % 4 + .5) / 4 * Math.PI) : Math.sin((y % 4 + .5) / 4 * Math.PI), fold = fbm(x, y, 4, 13);
    return [.5 + (th - .65) * .07 + (fold - .5) * .24, th * .08 + fold * .75, .72]; },
  ground: (x, y) => { const a = fbm(x, y, 5, 14), g = noise(x, y, 128, 128, 15), peb = sat((noise(x, y, 40, 40, 16) - .72) * 6);
    return [.5 + (a - .5) * .4 + (g - .5) * .26 + peb * .16, a * .4 + g * .25 + peb * .6, .75]; },
  foliage: (x, y) => { const l = noise(x, y, 40, 40, 17), m = noise(x, y, 20, 20, 18), d = sat((l - m) * 3 + .5);
    return [.5 + (d - .5) * .7, d, .65]; },
  rock: (x, y) => { const a = fbm(x, y, 4, 19), ridge = 1 - Math.abs(fbm(x, y, 6, 20) - .5) * 2, crack = sat((ridge - .93) * 14), g = noise(x, y, 80, 80, 21);
    return [.5 + (a - .5) * .55 + (g - .5) * .16 - crack * .25, a * .8 + g * .2 - crack * .4, .7]; },
  skin: (x, y) => { const a = fbm(x, y, 6, 22), g = noise(x, y, 128, 128, 23); return [.5 + (a - .5) * .1 + (g - .5) * .02, a * .12, .5 + (a - .5) * .1]; },
  snow: (x, y) => { const a = fbm(x, y, 4, 24), g = noise(x, y, 128, 128, 25); return [.5 + (a - .5) * .1 + (g > .93 ? .2 : 0), a * .7 + g * .12, .5 - (g > .9 ? .35 : 0)]; },
  brick: (x, y) => { const row = y >> 5, bx = (x + (row & 1) * 32) % 256, mortar = y % 32 < 3 || bx % 64 < 3 ? 1 : 0, tone = hash(bx >> 6, row, 26), g = fbm(x, y, 16, 27);
    return [.5 + (mortar ? .2 : (tone - .5) * .34 + (g - .5) * .26), mortar ? .15 : .7 + (g - .5) * .3, mortar ? .8 : .6]; },
  rubber: (x, y) => { const g = noise(x, y, 96, 96, 28), a = fbm(x, y, 5, 29); return [.5 + (g - .5) * .2 + (a - .5) * .18, g * .5, .55 + (a - .5) * .2]; },
};
function build() {
  const data = new Uint8Array(N * N * 4 * COUNT);
  (Object.keys(KIND) as Kind[]).forEach(k => {
    const off = KIND[k] * N * N * 4, f = PAINT[k];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [r, g, b] = f(x, y), i = off + (y * N + x) * 4; data[i] = sat(r) * 255; data[i + 1] = sat(g) * 255; data[i + 2] = sat(b) * 255; data[i + 3] = 255; }
  });
  const t = new THREE.DataArrayTexture(data, N, N, COUNT);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export const matterUniform = { value: build() };

// échelle (répétitions par mètre), force de la teinte, relief, rugosité, métal
export const MATTER_GLSL = /* glsl */`
uniform highp sampler2DArray uMat;
const vec4 MK[12] = vec4[12](
  vec4(.55,.42,.5,.9), vec4(.4,.75,1.1,.92), vec4(.8,.9,1.,.7), vec4(1.1,.55,.6,.42),
  vec4(2.2,.6,.9,.95), vec4(.42,.8,1.3,.96), vec4(1.3,.85,1.4,.8), vec4(.45,.85,2.2,.9),
  vec4(2.,.35,.35,.6), vec4(.35,.35,.9,.55), vec4(.5,.8,1.6,.9), vec4(2.5,.5,.5,.7));
vec4 matter(vec3 p, vec3 n, int k){
  vec3 a = abs(n);
  vec2 uv = a.y > a.x && a.y > a.z ? p.xz : (a.x > a.z ? p.zy : p.xy);
  return texture(uMat, vec3(uv * MK[k].x, float(k)));
}
float matterMetal(int k){ return k == 3 ? .45 : 0.; }
vec3 matterBump(vec3 pos, vec3 n, float h, float face){
  vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * face;
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - grad);
}`;
// greffe la matière dans un matériau standard : p et n sont les variables GLSL de position et de normale de la matière
export function injectMatter(s: { uniforms: any; fragmentShader: string }, p: string, n: string, kind: string, after: string) {
  s.uniforms.uMat = matterUniform;
  s.fragmentShader = s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
  int mk = int(${kind} + .5); vec4 mt = matter(${p}, ${n}, mk);
  float mfade = 1. - smoothstep(22., 60., length(vViewPosition));
  diffuseColor.rgb *= 1. + (mt.r - .5) * MK[mk].y * (.45 + .55 * mfade);
  ${after}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(MK[mk].w + (mt.b - .5) * .6, .08, 1.);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = matterMetal(mk);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = matterBump(-vViewPosition, normal, mt.g * MK[mk].z * .012 * mfade, faceDirection);');
}

// matière déduite de la couleur quand rien n'est précisé
const hsl = { h: 0, s: 0, l: 0 }, c = new THREE.Color(), exact = new Map<number, Kind>(), scenery = new Map<number, Kind>();
export const assign = (kind: Kind, ...colors: number[]) => { for (const v of colors) exact.set(v, kind); };
export const assignScenery = (kind: Kind, ...colors: number[]) => { for (const v of colors) scenery.set(v, kind); };
// feuillages, terres, roches et maçonneries des maps
assignScenery('snow', 0xe4ebf5);
assignScenery('foliage', 0x274a2c, 0x30592f, 0x3d6a37, 0x4a6b30, 0x6b8238, 0x7d9440, 0x6d8a3a, 0x8a9a48, 0x9a8a4a, 0x5f7a45, 0x2c5232, 0x3a6538, 0x4d7240, 0x2f5d34, 0x376b3a, 0x427a40, 0x24442a, 0x2d5232, 0x385f38);
assignScenery('ground', 0x5f7238, 0x7a6244, 0x5a4a32, 0xc9a66b, 0xa8875a);
assignScenery('rock', 0x7d8076, 0x8b8578, 0xa9724a, 0xbc8657, 0xa9653f, 0xbb7a4d, 0x4d6a5c);
assignScenery('fabric', 0xa8915f, 0xbda474);
assignScenery('brick', 0x8c5a45, 0x8a5a48, 0x9a5a44);
assignScenery('wood', 0x4e3624, 0x5b3d26, 0x8d6a38, 0x6d5138);
assign('skin', 0xc48a64, 0xa8754f, 0x8a5a3a, 0x65402b);
export function kindOf(color: number, worn = false): number {
  const known = (worn ? exact : scenery).get(color); if (known) return KIND[known];
  c.setHex(color).getHSL(hsl, THREE.SRGBColorSpace);
  const hue = hsl.h * 360, s = hsl.s, l = hsl.l;
  // porté : tissu, et cuir ou polymère pour les teintes sombres (le métal des armes est désigné explicitement)
  if (worn) return l < .14 ? KIND.rubber : KIND.fabric;
  if (s < .14) return l < .3 ? KIND.metal : KIND.concrete;
  if (hue >= 14 && hue < 46 && s > .22) return l < .46 ? KIND.wood : KIND.plaster;
  if (hue >= 55 && hue < 165) return KIND.metal;
  return s > .3 ? KIND.metal : KIND.plaster;
}

// ciel et sol vus par les reflets : sans lui, le métal paraît noir et les volumes plats
export function environment() {
  const W = 64, H = 32, data = new Uint8Array(W * H * 4);
  const stops: [number, number[]][] = [[0, [52, 44, 34]], [.42, [112, 100, 82]], [.5, [214, 216, 214]], [.62, [170, 196, 226]], [1, [96, 138, 196]]];
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1), i = Math.max(1, stops.findIndex(s => s[0] >= v)), [a, ca] = stops[i - 1], [b, cb] = stops[i], k = (v - a) / (b - a);
    for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - Math.hypot((x - 14) / 9, (y - 24) / 6)) * 90; // le soleil, pour les reflets
      for (let n = 0; n < 3; n++) data[(y * W + x) * 4 + n] = Math.min(255, ca[n] + (cb[n] - ca[n]) * k + glow);
      data[(y * W + x) * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, W, H); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
export const sky = environment();
export function lit(scene: THREE.Scene, strength: number) { scene.environment = sky; scene.environmentIntensity = strength; }
