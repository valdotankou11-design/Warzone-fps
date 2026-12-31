// Halos, flammes, fumée et étincelles des émotes : images douces peintes une fois, affichées face à la caméra.
import * as THREE from 'three';

export type Soft = 'glow' | 'flame' | 'smoke' | 'spark';
const textures = new Map<Soft, THREE.CanvasTexture>();
function texture(kind: Soft) {
  let t = textures.get(kind); if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const spot = (cx: number, cy: number, r: number, stops: [number, number][]) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  };
  if (kind === 'glow') spot(32, 32, 32, [[0, 1], [.25, .55], [.6, .14], [1, 0]]);
  else if (kind === 'spark') { spot(32, 32, 14, [[0, 1], [.4, .8], [1, 0]]); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(31, 4, 2, 56); x.fillRect(4, 31, 56, 2); }
  else if (kind === 'flame') { spot(32, 42, 20, [[0, 1], [.5, .6], [1, 0]]); spot(30, 28, 13, [[0, .65], [1, 0]]); spot(35, 16, 9, [[0, .45], [1, 0]]); }
  // fumée : bouffées superposées pour un bord irrégulier
  else for (let i = 0; i < 16; i++) spot(32 + Math.cos(i * 2.4) * (i * 1.05), 32 + Math.sin(i * 2.4) * (i * 1.05), 15 - i * .35, [[0, .32], [1, 0]]);
  textures.set(kind, t = new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const material = (kind: Soft, color: number, add: boolean) =>
  new THREE.SpriteMaterial({ map: texture(kind), color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !add });

// particule ; chacune a sa propre opacité
export function puff(p: THREE.Object3D, kind: Soft, color: number, size = .1, opacity = 1, add = kind !== 'smoke') {
  const m = material(kind, color, add); m.opacity = opacity;
  const s = new THREE.Sprite(m); s.raycast = () => {}; s.scale.setScalar(size); p.add(s); return s;
}
export const fade = (s: THREE.Sprite, opacity: number) => { s.material.opacity = Math.max(0, Math.min(1, opacity)); s.visible = s.material.opacity > .004; };

// anneau doux posé au sol (onde, cercle de feu ou d'énergie)
let hoop: THREE.CanvasTexture | undefined;
function hoopTexture() {
  if (hoop) return hoop;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 60, 128, 128, 128);
  for (const [at, a] of [[0, 0], [.55, .12], [.82, .95], [.9, .5], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  // grain : l'onde n'est pas un cercle parfait
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 500; i++) { const a = i * 2.399, r = 80 + (i * 37 % 48); x.fillStyle = `rgba(0,0,0,${.15 + (i % 5) * .08})`; x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + i % 7, 0, Math.PI * 2); x.fill(); }
  return hoop = new THREE.CanvasTexture(c);
}
// rayon extérieur égal à l'échelle
const hoopPlane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
export function halo(p: THREE.Object3D, color: number, opacity = 1) {
  const m = new THREE.Mesh(hoopPlane, new THREE.MeshBasicMaterial({ map: hoopTexture(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.raycast = () => {}; p.add(m); return m;
}

// flaque de lumière au sol : éclaire la scène sans ajouter de source (aucune recompilation des matériaux)
const flatPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function pool(p: THREE.Object3D, color: number) {
  const m = new THREE.Mesh(flatPlane, new THREE.MeshBasicMaterial({ map: texture('glow'), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.raycast = () => {}; p.add(m); return m;
}
