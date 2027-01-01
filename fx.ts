import { weapons } from './config';
// Effets de combat : particules, débris et marques recyclés (aucun objet créé en plein combat)
import * as THREE from 'three';
import { scene } from './world';

const touch = matchMedia('(pointer: coarse)').matches;
let quality = touch ? .65 : 1, slow = 0, level = 1; // level : réglage du joueur
export type Kind = 'concrete' | 'plaster' | 'metal' | 'sand' | 'snow' | 'dirt' | 'grass' | 'wood' | 'leaf' | 'flesh' | 'fabric' | 'rock' | 'brick' | 'rubber' | 'glass';
// marque laissée [rayon, couleur] ; rien sur la chair ni le feuillage
const MARK: Partial<Record<Kind, [number, number]>> = {
  concrete: [.07, 0x2a241c], plaster: [.08, 0x6b665c], metal: [.045, 0x1c1c20], sand: [.08, 0x6e5733], snow: [.11, 0x93a5c0], dirt: [.09, 0x3a2a1a],
  grass: [.08, 0x2f3a1c], wood: [.055, 0x3a2410], fabric: [.04, 0x3d3424], rock: [.065, 0x3c3a36], brick: [.075, 0x4a231a], rubber: [.035, 0x0b0b0b], glass: [.1, 0xdbe9f0],
};
type P = { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s0: number; s1: number; a: number; g: number; drag: number; c0: THREE.Color; c1: THREE.Color };
const R = (a = 1, b = -a) => b + Math.random() * (a - b);

// un nuage de points par mode de fusion : un seul appel de dessin chacun
function cloud(max: number, additive: boolean) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), col = new Float32Array(max * 4), size = new Float32Array(max);
  for (const [name, arr, n] of [['position', pos, 3], ['tint', col, 4], ['size', size, 1]] as const) geo.setAttribute(name, new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { scale: { value: 500 } },
    vertexShader: 'attribute vec4 tint; attribute float size; uniform float scale; varying vec4 v; void main(){ v = tint; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(512.0, size * scale / max(.3, -m.z)); gl_Position = projectionMatrix * m; }',
    // bord irrégulier pour éviter l'aspect « boule »
    fragmentShader: 'varying vec4 v; void main(){ vec2 p = gl_PointCoord - .5; float a = atan(p.y, p.x); float d = length(p) * (2.0 + .22 * sin(a * 5.0 + v.r * 40.0) + .14 * sin(a * 9.0)); float k = smoothstep(1.0, .35, d) * v.a; if (k < .01) discard; gl_FragColor = vec4(v.rgb, k); \n#include <colorspace_fragment>\n }',
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
  const list: (P | null)[] = Array(max).fill(null); let next = 0;
  return {
    mat,
    add(p: P) { list[next] = p; next = (next + 1) % max; },
    clear() { list.fill(null); },
    update(dt: number) {
      for (let i = 0; i < max; i++) {
        const p = list[i]; size[i] = 0; if (!p) continue;
        if ((p.t += dt) >= p.life) { list[i] = null; continue; }
        if (p.t < 0) continue; // particule retardée
        const k = p.t / p.life, d = Math.max(0, 1 - p.drag * dt);
        p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < .03 && p.g > 0) { p.y = .03; p.vy *= -.3; p.vx *= .6; p.vz *= .6; }
        pos.set([p.x, p.y, p.z], i * 3); size[i] = p.s0 + (p.s1 - p.s0) * Math.sqrt(k);
        col.set([p.c0.r + (p.c1.r - p.c0.r) * k, p.c0.g + (p.c1.g - p.c0.g) * k, p.c0.b + (p.c1.b - p.c0.b) * k, p.a * Math.min(1, k * 12) * (1 - k)], i * 4);
      }
      for (const n of ['position', 'tint', 'size']) geo.attributes[n].needsUpdate = true;
    },
  };
}
const soft = cloud(420, false), glow = cloud(460, true);
const colors = new Map<number, THREE.Color>(), C = (h: number) => colors.get(h) ?? colors.set(h, new THREE.Color(h)).get(h)!;

type Burst = { n: number; c0: number; c1?: number; v: number; up?: number; life: number; s0: number; s1: number; a?: number; g?: number; drag?: number; spread?: number; delay?: number; flat?: boolean; dir?: THREE.Vector3 };
function burst(layer: typeof soft, at: THREE.Vector3, o: Burst) {
  const n = Math.max(1, Math.round(o.n * quality * level)), sp = o.spread ?? 0;
  for (let i = 0; i < n; i++) {
    const a = R(Math.PI), u = o.flat ? 0 : R(1), r = Math.sqrt(1 - u * u), v = o.v * R(1, .4), d = o.dir;
    layer.add({ x: at.x + R(sp), y: at.y + R(sp * .5), z: at.z + R(sp), vx: Math.cos(a) * r * v + (d ? d.x * v : 0), vy: u * v + (o.up ?? 0) * R(1, .5) + (d ? d.y * v : 0), vz: Math.sin(a) * r * v + (d ? d.z * v : 0),
      t: -R(o.delay ?? 0, 0), life: o.life * R(1.25, .75), s0: o.s0, s1: o.s1 * R(1.3, .7), a: o.a ?? 1, g: o.g ?? 0, drag: o.drag ?? 1, c0: C(o.c0), c1: C(o.c1 ?? o.c0) });
  }
}

// débris solides instanciés
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), none = new THREE.Matrix4().makeScale(0, 0, 0);
function pool(geo: THREE.BufferGeometry, mat: THREE.Material, max: number) {
  const m = new THREE.InstancedMesh(geo, mat, max); m.frustumCulled = false;
  for (let i = 0; i < max; i++) { m.setMatrixAt(i, none); m.setColorAt(i, C(0xffffff)); }
  scene.add(m); return m;
}
const shards = pool(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 90);
const debris: ({ p: THREE.Vector3; v: THREE.Vector3; t: number; s: number } | null)[] = Array(90).fill(null); let di = 0;
function throwBits(at: THREE.Vector3, color: number, n: number, v: number, s: number) {
  for (let i = 0; i < Math.round(n * quality * level); i++) {
    debris[di] = { p: at.clone(), v: new THREE.Vector3(R(v), R(v, v * .3), R(v)), t: R(2, 1), s: s * R(1.5, .6) };
    shards.setColorAt(di, C(color)); di = (di + 1) % 90;
  }
  shards.instanceColor!.needsUpdate = true;
}
const decals = pool(new THREE.CircleGeometry(1, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 70);
let mark = 0;
function decal(at: THREE.Vector3, normal: THREE.Vector3, r: number, color: number) {
  Q.setFromUnitVectors(Z, normal); decals.setMatrixAt(mark, M.compose(V.copy(at).addScaledVector(normal, .012), Q, S.set(r, r, r))); decals.setColorAt(mark, C(color));
  decals.instanceMatrix.needsUpdate = true; decals.instanceColor!.needsUpdate = true; mark = (mark + 1) % 70;
}
// onde de choc et lumière uniques (aucun recompilage de shader)
const ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 32), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
const light = new THREE.PointLight(0xff9a3c, 0, 22); scene.add(light);
let wave = 1, shakePower = 0;

// retours joueur : santé critique et soins
const veil = (css: string) => { const d = document.body.appendChild(document.createElement('div')); d.style.cssText = `position:fixed;inset:0;pointer-events:none;opacity:0;z-index:1;${css}`; return d; };
const low = veil('box-shadow:inset 0 0 18vmin 4vmin #6d0000'), heal = veil('box-shadow:inset 0 0 14vmin #3fbf4a');
let lastHp = 100, pulse = 0;

export const fx = {
  density(v: number) { level = v; },
  impact(at: THREE.Vector3, normal: THREE.Vector3, kind: Kind, marks = true) {
    const o = { dir: normal, drag: 4 };
    // nuage de matière + éclats solides : la couleur et le comportement disent ce qu'on a touché
    const puff = (c0: number, c1: number, n: number, v: number, life: number, s1: number, g = 0, up = 0, a = .8) => burst(soft, at, { ...o, n, c0, c1, v, up, life, s0: .08, s1, a, g });
    const sparks = (n: number) => { burst(glow, at, { ...o, n, c0: 0xfff2b0, c1: 0xff6a10, v: 4, life: .28, s0: .07, s1: .03, g: 9, drag: 1 }); };
    switch (kind) {
      case 'metal': sparks(9); burst(glow, at, { n: 1, c0: 0xffffff, v: 0, life: .07, s0: .3, s1: .15 }); break;
      case 'wood': throwBits(at, 0x9b6b32, 5, 2.4, .045); throwBits(at, 0xd9b98a, 2, 2, .03); puff(0xb8955f, 0x8a6a40, 4, 1.1, .5, .4); break;
      case 'sand': puff(0xd2b47c, 0xb89a66, 9, 1.7, .75, .65, 2, .9); throwBits(at, 0x9a7d4e, 3, 2.2, .03); break;
      // neige : gerbe blanche et légère qui retombe en poudre, sans éclats sombres
      case 'snow': puff(0xffffff, 0xdfe8f6, 12, 1.5, .9, .5, 2.6, 1.6, .95); burst(soft, at, { dir: normal, n: 8, c0: 0xffffff, v: 2.2, up: 1.4, life: .6, s0: .035, s1: .02, g: 7, drag: 1 }); throwBits(at, 0xf2f6ff, 3, 1.8, .028); break;
      case 'dirt': puff(0x7a5d3c, 0x4f3b26, 7, 1.4, .6, .5, 3, .8); throwBits(at, 0x4a3622, 6, 2.6, .04); break;
      case 'grass': puff(0x6b5838, 0x4a3c26, 4, 1.1, .5, .35, 2); throwBits(at, 0x5c7a34, 6, 2.4, .035); break;
      case 'fabric': puff(0xc2ac7e, 0x9a875f, 6, .9, .6, .35, 1.5); throwBits(at, 0x8d7b54, 2, 1.6, .02); break;
      case 'rock': puff(0xb4ada0, 0x827b70, 6, 1.3, .6, .5); throwBits(at, 0x8b8578, 6, 3, .04); sparks(2); break;
      case 'brick': puff(0xb5715a, 0x8c5344, 7, 1.3, .65, .5); throwBits(at, 0x9a4a36, 5, 2.6, .045); break;
      case 'plaster': puff(0xf0ece2, 0xc9c4b8, 8, 1.3, .75, .6); throwBits(at, 0xd8d2c4, 3, 2, .03); break;
      case 'rubber': puff(0x3a3a3c, 0x202022, 4, .8, .45, .25); throwBits(at, 0x17181a, 3, 1.8, .025); break;
      case 'glass': burst(glow, at, { ...o, n: 8, c0: 0xffffff, c1: 0x9fd8ff, v: 3, life: .3, s0: .06, s1: .02, g: 8, drag: 1 }); throwBits(at, 0xcfe8f4, 8, 2.8, .03); break;
      case 'flesh': burst(soft, at, { ...o, n: 5, c0: 0x8a1515, c1: 0x3a0808, v: 1.4, life: .35, s0: .07, s1: .25, a: .85, g: 4 }); break;
      case 'leaf': burst(soft, at, { n: 8, c0: 0x4f8a3a, v: 1.6, life: .9, s0: .08, s1: .08, g: 2.5 }); break;
      default: puff(0xcfcabc, 0x8d897f, 7, 1.3, .65, .55); throwBits(at, 0x9a968b, 4, 2.2, .035);
    }
    const m = MARK[kind]; if (marks && m) decal(at, normal, m[0], m[1]);
  },
  explosion(at: THREE.Vector3, road: boolean, eye: THREE.Vector3) {
    const p = at.clone(); p.y = Math.max(.25, p.y); const dust = road ? 0x8f8b84 : 0xc9a973;
    burst(glow, p, { n: 3, c0: 0xffffff, c1: 0xffd27a, v: 0, life: .12, s0: 3, s1: 6.5 }); // flash
    burst(glow, p, { n: 34, c0: 0xffe9a0, c1: 0xd0350a, v: 6, up: 2, life: .5, s0: .7, s1: 2.3, drag: 5, spread: .3 }); // boule de feu
    burst(glow, p, { n: 34, c0: 0xffd070, c1: 0xff4a00, v: 13, up: 3, life: .8, s0: .12, s1: .05, g: 14, drag: .6 }); // étincelles
    burst(soft, p, { n: 30, c0: 0x3a332c, c1: 0x8b8781, v: 2.4, up: 2.2, life: 3.6, s0: .8, s1: 3.4, a: .6, drag: 1.6, spread: .6, delay: .25 }); // fumée
    burst(soft, p.clone().setY(.25), { n: 26, c0: dust, v: 9, up: .5, life: 1.3, s0: .4, s1: 2, a: .65, drag: 3.2, flat: true }); // onde de poussière
    throwBits(p, road ? 0x55524d : 0x8a6f45, 22, 7, .11);
    if (at.y < .6) decal(new THREE.Vector3(at.x, .02, at.z), new THREE.Vector3(0, 1, 0), 1.6, 0x1d1913);
    ring.position.set(p.x, .1, p.z); ring.visible = true; wave = 0; light.position.set(p.x, p.y + 1, p.z); light.intensity = 90;
    shakePower = Math.max(shakePower, Math.max(0, 1 - eye.distanceTo(p) / 22));
  },
  // feu d'artifice : bouquet d'étincelles qui s'ouvre puis retombe
  firework(at: THREE.Vector3, color: number) {
    burst(glow, at, { n: 1, c0: 0xffffff, c1: color, v: 0, life: .22, s0: 14, s1: 22, a: .8 });
    burst(glow, at, { n: 64, c0: color, c1: color, v: 15, life: 1.9, s0: 2.4, s1: .9, g: 3.5, drag: 1.3 });
    burst(glow, at, { n: 18, c0: 0xffffff, c1: color, v: 8, life: 1.3, s0: 1.4, s1: .4, g: 4, drag: 1.2 });
  },
  trail(at: THREE.Vector3) { burst(soft, at, { n: 1, c0: 0xd8d8d0, v: .1, life: .5, s0: .08, s1: .3, a: .45 }); },
  muzzle(cam: THREE.Camera, id: number) {
    const gun = weapons[id].like;
    cam.getWorldDirection(V); const at = cam.localToWorld(new THREE.Vector3(.17, -.13, gun === 1 ? -.8 : -1.15));
    burst(soft, at, { n: gun === 2 ? 4 : gun === 3 ? 5 : 1, c0: 0xc9c9c4, v: .25, up: .3, life: gun > 1 ? .8 : .4, s0: .03, s1: gun > 1 ? .3 : .12, a: .25, dir: V.clone() });
    if (gun === 3) burst(glow, at, { n: 7, c0: 0xffc050, c1: 0xff5000, v: 2, life: .15, s0: .03, s1: .01, dir: V.clone().multiplyScalar(3) });
  },
  tracer(from: THREE.Vector3, to: THREE.Vector3) {
    const d = to.clone().sub(from), len = d.length(); if (len < 3) return; d.divideScalar(len);
    for (let i = 0; i < 3; i++) glow.add({ x: from.x + d.x * (1 + i * .25), y: from.y + d.y * (1 + i * .25), z: from.z + d.z * (1 + i * .25), vx: d.x * 90, vy: d.y * 90, vz: d.z * 90, t: 0, life: Math.min(.4, len / 90), s0: .11, s1: .11, a: 1, g: 0, drag: 0, c0: C(0xfff0b0), c1: C(0xffa030) });
  },
  dust(x: number, z: number, big = false) { burst(soft, new THREE.Vector3(x, .1, z), { n: big ? 12 : 2, c0: 0xc4ad80, v: big ? 2 : .5, up: .3, life: big ? 1.1 : .6, s0: .15, s1: big ? 1.1 : .5, a: .45, drag: 3, flat: true }); },
  clear() { soft.clear(); glow.clear(); debris.fill(null); for (let i = 0; i < 90; i++) shards.setMatrixAt(i, none); for (let i = 0; i < 70; i++) decals.setMatrixAt(i, none); shards.instanceMatrix.needsUpdate = decals.instanceMatrix.needsUpdate = true; ring.visible = false; light.intensity = shakePower = 0; low.style.opacity = heal.style.opacity = '0'; lastHp = 100; },
  // à appeler après le placement de la caméra
  update(dt: number, cam: THREE.PerspectiveCamera, height: number, hp: number) {
    slow = dt > .03 ? slow + dt : Math.max(0, slow - dt); if (slow > 2) quality = .45; // appareil à la peine
    soft.mat.uniforms.scale.value = glow.mat.uniforms.scale.value = height / (2 * Math.tan(cam.fov * Math.PI / 360));
    soft.update(dt); glow.update(dt);
    for (let i = 0; i < 90; i++) {
      const d = debris[i]; if (!d) continue;
      if ((d.t -= dt) <= 0) { debris[i] = null; shards.setMatrixAt(i, none); continue; }
      d.v.y -= 16 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < .05) { d.p.y = .05; d.v.multiplyScalar(.5); d.v.y = Math.abs(d.v.y); }
      const s = d.s * Math.min(1, d.t * 2); shards.setMatrixAt(i, M.compose(d.p, Q.setFromEuler(E.set(d.t * 7, d.t * 5, 0)), S.set(s, s, s)));
    }
    shards.instanceMatrix.needsUpdate = true;
    if (ring.visible) { wave += dt * 2.8; ring.scale.setScalar(.5 + wave * 7); ring.material.opacity = Math.max(0, .6 * (1 - wave)); ring.visible = wave < 1; }
    light.intensity *= Math.max(0, 1 - dt * 8);
    if (shakePower > .01) { const k = shakePower * (touch ? .6 : 1); cam.position.x += R(.12 * k); cam.position.y += R(.12 * k); cam.rotation.z += R(.03 * k); shakePower *= Math.max(0, 1 - dt * 4.5); }
    pulse += dt; low.style.opacity = hp > 0 && hp < 35 ? (.45 + .3 * Math.sin(pulse * 5)).toFixed(2) : '0';
    if (hp > lastHp + 3) heal.style.opacity = '.8'; else heal.style.opacity = Math.max(0, +heal.style.opacity - dt * 1.6).toFixed(2); lastHp = hp;
  },
};
