// Cinématique de chargement : la mascotte pose les lettres de VORAKEN et prend la place du O.
// Un toucher (ou une touche) saute à l'image finale ; un second toucher ouvre le menu.
import './intro.css';
import { backdrop } from './backdrop';
import * as THREE from 'three';
import { composeMusic } from './intromusic';
import { addShotSounds, makeShatter, snapshot, SHOT, IMPACT, BREAK } from './introshot';
import { settings } from './settings';

export const SPEED = 1.85; // vitesse de la cinématique (1 = 23 s, 1.85 = 12 s ; avec le tir final, environ 16 s au total)
const HOLD = 1.4;      // secondes pendant lesquelles l'image finale reste affichée

export function createIntro(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, .1, 200);
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x6a6048, 1.9));
  const sun = new THREE.DirectionalLight(0xffedc4, 2.1); sun.position.set(-4, 6, 8); scene.add(sun);
  const mats = new Map<number, THREE.Material>();
  const mat = (c: number) => mats.get(c) ?? mats.set(c, new THREE.MeshLambertMaterial({ color: c, flatShading: true, side: THREE.DoubleSide })).get(c)!;
  const G = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), ball: new THREE.IcosahedronGeometry(1, 1), rock: new THREE.DodecahedronGeometry(1), cone: new THREE.ConeGeometry(1, 1, 8) };
  function p(parent: THREE.Object3D, g: keyof typeof G, c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(G[g], mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  }
  const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  // ───── mascotte ─────
  const SKIN = 0xf2c29a, MASK = 0x2a2723, HELM = 0xd9a21f, HELM2 = 0xa97a12, VEST = 0x8f9468, VEST2 = 0x6f744d, SUIT = 0x4a5258, GLOVE = 0x2b2521, BOOT = 0x4a2f1f, RED = 0xd8412f;
  const hero = group(scene), body = group(hero);
  const legs = [-1, 1].map(s => { const l = group(hero, s * .3, .72, 0); p(l, 'box', SUIT, 0, -.22, 0, .34, .42, .38); p(l, 'ball', 0x70787e, 0, -.3, .2, .14, .14, .09); p(l, 'box', BOOT, 0, -.57, .08, .42, .28, .56); p(l, 'box', 0x17120e, 0, -.69, .09, .45, .08, .6); return l; });
  p(body, 'box', SUIT, 0, .82, 0, .86, .34, .56); p(body, 'box', 0x1d1f18, 0, .96, 0, .96, .14, .66);
  p(body, 'box', VEST, 0, 1.33, 0, 1.04, .7, .7); p(body, 'box', VEST2, 0, 1.7, 0, .84, .1, .6);
  for (const x of [-.36, -.12, .12, .36]) { p(body, 'box', VEST2, x, 1.12, .39, .21, .3, .13); p(body, 'box', 0xd8c27a, x, 1.21, .47, .05, .05, .03); }
  p(body, 'box', 0x23221f, -.28, 1.5, .38, .2, .26, .08); for (const y of [1.45, 1.5, 1.55]) p(body, 'box', 0x8b8b80, -.28, y, .425, .13, .018, .01);
  p(body, 'cyl', 0x9fbf4a, .27, 1.48, .41, .09, .27, .09); p(body, 'cyl', 0x3b3b33, .27, 1.64, .41, .07, .07, .07);
  p(body, 'box', VEST2, 0, 1.35, -.46, .78, .62, .28); p(body, 'cyl', 0xc9c4ae, 0, 1.75, -.5, .15, .9, .15, 0, 0, 1.5708); p(body, 'cyl', 0x222222, .3, 2.05, -.55, .018, .8, .018); p(body, 'ball', RED, .3, 2.46, -.55, .06, .06, .06);
  p(body, 'cyl', RED, 0, 1.78, 0, .44, .17, .4); p(body, 'cone', RED, 0, 1.6, .38, .24, .34, .08, 3.1416);
  const head = group(body, 0, 2.32, 0);
  p(head, 'ball', MASK, 0, 0, 0, .66, .62, .62); p(head, 'ball', SKIN, 0, .04, .34, .47, .31, .34); p(head, 'box', MASK, 0, -.24, .5, .8, .3, .3); p(head, 'ball', MASK, 0, -.3, .34, .54, .32, .38);
  const eyes = [-1, 1].map(s => p(head, 'ball', 0x1a0f0c, s * .18, .05, .67, .065, .09, .045));
  for (const s of [-1, 1]) { p(head, 'box', 0x5a1d12, s * .19, .19, .67, .24, .07, .07, 0, 0, s * .33); p(head, 'ball', 0xffffff, s * .18 + .025, .085, .713, .02, .02, .01); }
  p(head, 'ball', HELM, 0, .34, -.06, .77, .53, .74); p(head, 'box', HELM, -.66, 0, -.08, .16, .62, .7); p(head, 'box', HELM, .66, 0, -.08, .16, .62, .7); p(head, 'box', HELM, 0, .02, -.6, 1.2, .66, .18);
  p(head, 'box', HELM2, 0, .31, .6, 1.3, .1, .2);
  const visor = group(head, 0, .5, .34); p(visor, 'box', HELM, 0, .19, .3, 1.22, .12, .66, -.55); p(visor, 'box', 0x20343c, 0, .215, .335, .86, .125, .2, -.55); p(visor, 'box', HELM2, 0, .02, .6, 1.26, .14, .1, -.55);
  for (const s of [-1, 1]) { p(head, 'cyl', HELM2, s * .74, .3, .12, .12, .1, .12, 0, 0, 1.5708); p(head, 'box', HELM, s * .66, .42, .33, .09, .14, .55, -.45); }
  p(head, 'box', RED, 0, .82, -.1, .14, .08, .6);
  const arms = [-1, 1].map(s => { const a = group(body, s * .62, 1.6, 0); p(a, 'ball', VEST2, 0, 0, 0, .27, .25, .3); p(a, 'box', SUIT, s * .06, -.26, 0, .28, .46, .32); const f = group(a, s * .07, -.48, 0); p(f, 'box', SUIT, 0, -.14, 0, .26, .3, .3); p(f, 'rock', GLOVE, 0, -.38, .02, .23, .24, .23); return { a, f, s }; });

  // ───── arme, éclair et balle du final ─────
  const gun = group(body, .08, 1.3, .9);
  p(gun, 'box', 0x59626e, 0, 0, 0, .24, .3, .8); p(gun, 'box', 0x15171a, 0, .2, -.02, .12, .1, .5); p(gun, 'cyl', 0x8a94a2, 0, .03, .7, .09, .65, .09, Math.PI / 2); p(gun, 'cyl', 0x14161a, 0, .03, 1.06, .13, .14, .13, Math.PI / 2);
  p(gun, 'box', 0x8c5227, 0, -.05, .42, .29, .24, .36); p(gun, 'box', 0x8c5227, 0, -.08, -.52, .2, .34, .3); p(gun, 'box', 0x1b1d22, 0, -.3, .12, .17, .36, .2, -.3); p(gun, 'box', 0x1b1d22, 0, .27, .34, .07, .12, .07);
  gun.visible = false;
  const glow = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  const flashMat = glow(0xffc23c), flash = group(gun, 0, .03, 1.2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, m = new THREE.Mesh(G.cone, flashMat); m.position.set(Math.cos(a) * .38, Math.sin(a) * .38, 0); m.scale.set(.14, i % 2 ? .5 : .8, .05); m.rotation.z = a - Math.PI / 2; flash.add(m); }
  const core = new THREE.Mesh(G.ball, glow(0xfff0b0)); core.scale.set(.3, .3, .3); flash.add(core); flash.visible = false;
  const bullet = group(scene), trail = glow(0xff9a2e);
  p(bullet, 'ball', 0xd9a53c, 0, 0, 0, .09, .09, .12); const halo = new THREE.Mesh(G.ball, trail); halo.scale.set(.15, .15, .15); bullet.add(halo); bullet.visible = false;

  // ───── lettres en volume (quadrilatères convexes, sens antihoraire) ─────
  type P2 = number[];
  function mesh(parent: THREE.Object3D, tris: number[][], color: number) {
    const g = new THREE.BufferGeometry(), nor: number[] = [];
    for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = tris.slice(i, i + 3), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
      for (let k = 0; k < 3; k++) nor.push(n[0] / l, n[1] / l, n[2] / l);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    parent.add(new THREE.Mesh(g, mat(color)));
  }
  function prism(parent: THREE.Object3D, pts: P2[], front: number, side: number) {
    const z = .275, face: number[][] = [], edge: number[][] = [];
    for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) face.push([q[0], q[1], z]);
    pts.forEach((a, i) => { const c = pts[(i + 1) % pts.length]; edge.push([a[0], a[1], z], [a[0], a[1], -z], [c[0], c[1], -z], [a[0], a[1], z], [c[0], c[1], -z], [c[0], c[1], z]); });
    mesh(parent, face, front); mesh(parent, edge, side);
  }
  const q = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const GLYPH: Record<string, [number, P2[][]]> = {
    V: [2.1, [[[0, 2.6], [.75, 0], [1.3, 0], [.55, 2.6]], [[.75, 0], [1.3, 0], [2.1, 2.6], [1.55, 2.6]]]],
    K: [1.8, [q(0, 0, .5, 2.6), [[.5, .95], [1.8, 2.6], [1.18, 2.6], [.5, 1.7]], [[.68, 1.28], [1.16, 0], [1.8, 0], [1.08, 1.8]]]],
    W: [2.5, [[[0, 2.6], [.45, 0], [.95, 0], [.5, 2.6]], [[.45, 0], [.95, 0], [1.5, 1.9], [1, 1.9]], [[1, 1.9], [1.55, 0], [2.05, 0], [1.5, 1.9]], [[1.55, 0], [2.05, 0], [2.5, 2.6], [2, 2.6]]]],
    A: [2, [[[0, 0], [.52, 0], [1.15, 2.6], [.7, 2.6]], [[1.48, 0], [2, 0], [1.3, 2.6], [.85, 2.6]], q(.45, .65, 1.55, 1.05), q(.75, 2.25, 1.25, 2.6)]],
    R: [1.75, [q(0, 0, .5, 2.6), q(.5, 2.15, 1.35, 2.6), [[1.3, 1.1], [1.75, 1.45], [1.75, 2.3], [1.3, 2.6]], q(.5, 1.1, 1.35, 1.55), [[1.18, 0], [1.75, 0], [1.2, 1.2], [.65, 1.2]]]],
    Z: [1.75, [q(0, 2.12, 1.75, 2.6), q(0, 0, 1.75, .48), [[0, .48], [.62, .48], [1.75, 2.12], [1.13, 2.12]]]],
    N: [1.8, [q(0, 0, .48, 2.6), q(1.32, 0, 1.8, 2.6), [[1.32, 0], [1.8, 0], [.48, 2.6], [0, 2.6]]]],
    E: [1.6, [q(0, 0, .5, 2.6), q(.5, 2.12, 1.6, 2.6), q(.5, 1.08, 1.35, 1.52), q(.5, 0, 1.6, .48)]],
    F: [1.6, [q(0, 0, .5, 2.6), q(.5, 2.12, 1.6, 2.6), q(.5, 1.08, 1.35, 1.52)]],
    P: [1.7, [q(0, 0, .5, 2.6), q(.5, 2.15, 1.3, 2.6), [[1.25, 1.05], [1.7, 1.4], [1.7, 2.3], [1.25, 2.6]], q(.5, 1.05, 1.3, 1.5)]],
    S: [1.6, [q(.3, 2.12, 1.6, 2.6), [[0, 1.6], [.5, 1.45], [.5, 2.3], [0, 2.3]], [[0, 2.3], [.3, 2.12], [.5, 2.6], [.3, 2.6]], q(.2, 1.08, 1.4, 1.55), [[1.1, .3], [1.6, .3], [1.6, 1.15], [1.1, 1.3]], q(0, 0, 1.3, .48), [[1.1, 0], [1.3, 0], [1.6, .3], [1.1, .48]]]],
  };
  function letter(ch: string, front: number, side: number) {
    const g = group(scene), [w, quads] = GLYPH[ch];
    quads.forEach((pts, i) => prism(group(g, 0, 0, i * .004), pts.map(([x, y]) => [x - w / 2, y]), front, side));
    g.visible = false; return g;
  }
  // cases du mot : la deuxième (le O) reste réservée à la mascotte
  const gap = .3, widths = [2.1, 1.9, 1.75, 2, 1.8, 1.6, 1.8]; let cx = -(widths.reduce((a, b) => a + b) + gap * 6) / 2;
  const slot = widths.map(w => { const x = cx + w / 2; cx += w + gap; return x; }), O = slot[1];
  const cell = (k: number) => slot[k < 1 ? k : k + 1]; // case de la k-ième lettre portée
  const L = ['V', 'R', 'A', 'K', 'E', 'N'].map(c => letter(c, 0xe8e6da, 0x65745a));
  // soulignement tactique : trois traits ambre qui se posent sous le mot, à la fin
  const marks = [0, 1, 2].map(() => { const g = group(scene); prism(g, q(-1.9, 0, 1.9, .2), 0xd58b3f, 0x8a5a28); g.visible = false; return g; });
  const shade = (o: number) => new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: o, depthWrite: false });
  const disc = (x: number, m: THREE.Material) => { const d = new THREE.Mesh(G.cyl, m); d.position.set(x, -.02, 0); d.scale.set(.95, .01, .5); scene.add(d); return d; };
  const shadow = disc(0, shade(.35)), letterShadow = [0, 2, 3, 4, 5, 6].map(i => { const d = disc(slot[i], shade(.28)); d.visible = false; return d; });
  const dust = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(G.rock, new THREE.MeshBasicMaterial({ color: 0xcdbf92, transparent: true })); m.visible = false; scene.add(m); return m; });

  // ───── scénario ─────
  const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (t: number) => t * t * (3 - 2 * t);
  const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
  const LANE = 2.1, STAND = 1.25, OFF = 14.5, BACK = Math.PI, RIGHT = 1.15, LEFT = -1.15, SIZE = .78;
  type Kind = 'run' | 'carry' | 'turn' | 'place' | 'look' | 'final';
  type Seg = { t0: number; t1: number; x0: number; z0: number; x1: number; z1: number; yaw0: number; yaw: number; kind: Kind; letter: number };
  const segs: Seg[] = [], drops: number[] = [];
  let t = .4, x = -OFF, z = LANE, yaw = RIGHT;
  function step(kind: Kind, dur: number, x1: number, z1: number, face: number, carried = -1) {
    // rotation par le plus court chemin
    const to = yaw + Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw));
    segs.push({ t0: t, t1: t + dur, x0: x, z0: z, x1, z1, yaw0: yaw, yaw: to, kind, letter: carried });
    t += dur; x = x1; z = z1; yaw = to;
  }
  // apporte la lettre k, se retourne (dos à la caméra) et la pose dans sa case
  function deliver(k: number, dur: number) {
    const sx = cell(k);
    step('carry', dur, sx, LANE, sx > x ? RIGHT : LEFT, k);
    step('turn', .45, sx, STAND, BACK, k);
    step('place', .65, sx, STAND, BACK, k); drops.push(t - .1);
  }
  for (let k = 0; k < 4; k++) {
    if (k) { step('run', .25, x, LANE, LEFT); step('run', .5 + k * .08, -OFF, LANE, LEFT); }
    deliver(k, 1 + k * .09);
  }
  // il s'arrête à la place vide du O, réfléchit, puis va chercher la fin du mot
  step('run', .3, x, LANE, LEFT); step('run', .4, O, LANE, LEFT); step('run', .35, O, 0, BACK); step('look', 1, O, 0, 0);
  for (let k = 4; k < 6; k++) { step('run', .3, x, LANE, RIGHT); step('run', .65, OFF, LANE, RIGHT); deliver(k, 1); }
  step('run', .3, x, LANE, x > O ? LEFT : RIGHT); step('run', .45, O, LANE, LEFT); step('run', .4, O, 0, BACK);
  const END = t;
  step('final', .5, O, 0, 0);
  const fpsAt = [0, 1, 2].map(i => END + .7 + i * .17), duration = END + 1.6;

  function fit(width: number, height: number) {
    cam.aspect = width / height; cam.updateProjectionMatrix();
  }
  function frame(time: number, outro = -1) {
    const s = time < segs[0].t0 ? segs[0] : segs.find(s => time < s.t1) ?? segs[segs.length - 1];
    const k = span(time, s.t0, s.t1), moving = (s.x0 !== s.x1 || s.z0 !== s.z1) && time > s.t0 && time < s.t1;
    const px = mix(s.x0, s.x1, k), pz = mix(s.z0, s.z1, ease(k));
    const face = mix(s.yaw0, s.yaw, ease(span(time, s.t0, s.t0 + (s.kind === 'turn' ? .3 : .2))));
    const phase = time * 11, sw = moving ? Math.sin(phase) : 0;
    const hop = s.kind === 'look' ? Math.abs(Math.sin(span(time, s.t0, s.t0 + .5) * Math.PI)) * .4 : s.kind === 'final' ? Math.abs(Math.sin(span(time, s.t0, s.t0 + .5) * Math.PI)) * .6 : 0;
    const bob = moving ? Math.abs(Math.cos(phase)) * .13 : Math.sin(time * 3) * .012;
    hero.position.set(px, bob + hop, pz); hero.rotation.set(0, face, 0); hero.scale.set(SIZE, SIZE, SIZE);
    legs[0].rotation.x = sw * .85; legs[1].rotation.x = -sw * .85;
    // pose de la lettre : 0 = au-dessus de la tête, 1 = au sol
    const low = s.kind === 'place' ? ease(span(time, s.t0 + .05, s.t1 - .15)) : 0, up = s.kind === 'place' ? span(time, s.t1 - .12, s.t1) : 0;
    body.rotation.x = (moving ? (s.letter >= 0 ? .06 : .18) : 0) + Math.sin(low * Math.PI * .5) * .35 * (1 - up);
    head.rotation.set(0, 0, s.kind === 'look' ? Math.sin((time - s.t0) * 5) * .07 : 0);
    const carrying = s.letter >= 0 && time >= s.t0 && !(s.kind === 'place' && time >= s.t1 - .1);
    const salute = s.kind === 'final' ? ease(span(time, END + .6, END + .95)) : 0, thumb = s.kind === 'look' ? ease(span(time, s.t0 + .25, s.t0 + .55)) : 0;
    for (const { a, f, s: side } of arms) {
      if (s.kind === 'place' && !up) { a.rotation.set(mix(-2.9, -1, low), 0, side * mix(.3, .12, low)); f.rotation.set(-.15, 0, 0); }
      else if (carrying) { a.rotation.set(0, 0, side * 2.65); f.rotation.set(0, 0, side * .35); }
      else {
        a.rotation.set(moving ? -sw * side * .9 : 0, 0, side * .16); f.rotation.set(moving ? -.5 : 0, 0, 0);
        const g = salute || thumb; if (side > 0 && g) { a.rotation.set(-.2 * g, 0, .16 + 1.55 * g); f.rotation.set(0, 0, 1.75 * g); }
      }
    }
    for (const e of eyes) e.scale.y = .09 * (time % 2.7 < .1 ? .15 : 1);
    shadow.position.set(px, -.02, pz);

    L.forEach((g, n) => {
      const sx = cell(n), put = segs.find(o => o.kind === 'place' && o.letter === n)!;
      let on = true;
      if (time >= put.t1 - .1) { // posée : petit rebond
        const after = time - (put.t1 - .1), squash = Math.exp(-after * 9) * Math.cos(after * 28) * .12;
        const settle = ease(span(after, 0, .15));
        g.position.set(sx, 0, 0); const sc = mix(.9, 1, settle); g.scale.set(sc * (1 + squash), sc * (1 - squash), sc); g.rotation.set(0, 0, 0);
      } else if (carrying && s.letter === n) {
        // dans les mains : au-dessus de la tête, puis descendue devant lui
        const sc = mix(.78, .9, low);
        g.position.set(mix(px, sx, low), mix(2.75 + bob, 0, low), mix(pz, 0, low)); g.scale.set(sc, sc, sc); g.rotation.set(0, 0, moving ? Math.sin(phase * .5) * .05 : 0);
      } else on = false;
      g.visible = on; letterShadow[n].visible = time >= put.t1 - .1;
    });
    marks.forEach((g, i) => {
      const u = ease(span(time, fpsAt[i], fpsAt[i] + .3));
      g.visible = u > 0; g.position.set((i - 1) * 4.3 + (1 - u) * -3, -.85, .2); g.scale.set(u, 1, 1);
    });
    let used = 0, shake = 0;
    for (const at of drops) {
      const age = time - at; if (age < 0 || age > .45) continue;
      shake += Math.sin(age * 70) * Math.max(0, .3 - age) * .2;
      const sx = cell(drops.indexOf(at));
      for (let j = 0; j < 8; j++) {
        const m = dust[used++ % dust.length], an = j / 8 * 6.28, sc = .15 * (1 - age * 1.8); m.visible = true;
        m.position.set(sx + Math.cos(an) * (.8 + age * 3), .1 + age * .5, Math.sin(an) * (.4 + age * 1.6)); m.scale.set(sc, sc, sc);
        (m.material as THREE.MeshBasicMaterial).opacity = .8 * (1 - age * 2);
      }
    }
    for (; used < dust.length; used++) dust[used].visible = false;
    // caméra : le mot entier reste visible quel que soit le format de l'écran
    const zoom = ease(span(time, END, END + 1.1)), half = Math.tan(cam.fov * Math.PI / 360);
    const dist = Math.max(mix(25, 23.5, zoom), 8.4 / (half * cam.aspect));
    cam.position.set(0, mix(4.3, 3.2, zoom) + shake, dist); cam.lookAt(0, mix(1.6, .55, zoom) + shake, 0);
    // final : il lève son arme vers nous, la caméra se rapproche, il tire
    gun.visible = outro > .05; flash.visible = bullet.visible = false;
    if (outro > 0) {
      const aim = ease(span(outro, 0, .65)), kick = outro > SHOT ? Math.exp(-(outro - SHOT) * 9) : 0;
      const near = Math.max(8.5, 1.9 / (half * cam.aspect));
      cam.position.set(mix(0, O, aim), mix(cam.position.y, 2.1, aim), mix(cam.position.z, near, aim));
      cam.lookAt(mix(0, O, aim), mix(.55, 1.35, aim), 0);
      hero.rotation.y = 0; hero.position.y = 0; head.rotation.set(.06 * aim, 0, -.12 * aim);
      body.rotation.x = -.14 * kick;
      for (const { a, f, s: side } of arms) { a.rotation.set(mix(0, side > 0 ? -1.15 : -1.45, aim), 0, mix(side * .16, side > 0 ? -.3 : .62, aim)); f.rotation.set(-.3 * aim, 0, 0); }
      gun.position.set(.08, mix(.7, 1.33, aim), mix(.55, .92, aim) - kick * .25); gun.rotation.set(mix(.9, -.08, aim) - kick * .2, -.95 * (1 - ease(span(outro, .7, .95))), 0); // de profil, puis braquée vers nous
      const size = ease(span(outro, .02, .3)) * 1.3; gun.scale.set(size, size, size);
      flash.visible = outro > SHOT && outro < SHOT + .14; flash.rotation.z = outro * 40;
      const fly = span(outro, SHOT + .03, IMPACT);
      if (fly > 0 && outro < IMPACT) { // la balle fonce vers l'écran
        const from = new THREE.Vector3(O + .06, 1.07, 1.7), to = cam.position.clone().add(new THREE.Vector3(0, -.01, -.75)), k2 = fly * fly;
        bullet.visible = true; bullet.position.set(mix(from.x, to.x, k2), mix(from.y, to.y, k2), mix(from.z, to.z, k2));
        const g = .7 + k2 * .5; bullet.scale.set(g, g, g);
      }
      if (kick > .2) cam.position.x += Math.sin(outro * 90) * kick * .08;
    }
    renderer.render(scene, cam);
  }
  return { fit, frame, duration, drops, fpsAt, end: END };
}

// affiche l'intro par-dessus le jeu, puis appelle done() une seule fois
export function playIntro(done: () => void) {
  // le jeu a démarré : on annule l'alerte de index.html, quelle que soit la durée de l'intro
  document.body.dataset.started = '1'; document.querySelector('#crash.late')?.remove();
  const box = document.getElementById('intro');
  if (!box) return done();
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { box.remove(); return done(); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const title = box.querySelector('b'), hint = box.querySelector('small')!;
  box.prepend(renderer.domElement);
  const scenery = backdrop(); box.prepend(scenery);
  const intro = createIntro(renderer);
  const white = box.appendChild(document.createElement('i'));
  const resize = () => { if (shards) return; const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight; renderer.setSize(w, h); intro.fit(w, h); };
  let shards: ReturnType<typeof makeShatter> | undefined, glass: CanvasRenderingContext2D;
  resize(); addEventListener('resize', resize);
  const rot = document.getElementById('rot'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const length = intro.duration / SPEED, musicEnd = length + HOLD; // la musique s'arrête, puis vient le coup de feu
  let time = 0, last = 0, began = false, finished = false, skipped = false; // time : secondes réelles depuis le début

  // Son : un navigateur ne le joue qu'après un geste de l'utilisateur
  let audio: AudioContext | undefined, gain: GainNode, buffer: AudioBuffer, source: AudioBufferSourceNode | undefined, finale = 0, startedAt = 0;
  try {
    if (settings.vol > 0) {
      audio = new AudioContext(); gain = audio.createGain(); gain.gain.value = settings.vol; gain.connect(audio.destination);
      const music = composeMusic(22050, musicEnd, intro.drops.map(t => t / SPEED), intro.fpsAt.map(t => (t + .25) / SPEED), intro.end / SPEED);
      const all = new Float32Array(Math.ceil((musicEnd + IMPACT + BREAK) * 22050)); all.set(music.samples); addShotSounds(all, 22050, musicEnd);
      buffer = audio.createBuffer(1, all.length, 22050); buffer.getChannelData(0).set(all); finale = music.finale;
    }
  } catch { audio = undefined; }
  function play(at: number) {
    if (!audio) return;
    source?.stop(); source = audio.createBufferSource(); source.buffer = buffer; source.connect(gain); source.start(0, at);
    startedAt = audio.currentTime - at;
  }
  // tout geste (y compris le bouton « Passer en paysage ») débloque le son
  const unlock = () => { audio?.resume().catch(() => {}); };
  const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];
  GESTURES.forEach(g => addEventListener(g, unlock, true));
  audio?.resume().catch(() => {});

  function begin() {
    if (began) return; began = true; title?.remove();
    hint.textContent = 'Touchez pour passer';
    if (still) jump(); else play(0);
  }
  function jump() {
    skipped = true; hint.textContent = 'Touchez pour continuer';
    play(finale); time = finale; // accord final
  }
  function close() {
    if (finished) return; finished = true;
    removeEventListener('resize', resize); removeEventListener('keydown', press);
    GESTURES.forEach(g => removeEventListener(g, unlock, true));
    box!.classList.add('done'); if (!shards) done();
    if (audio) { gain.gain.setTargetAtTime(0, audio.currentTime, .15); setTimeout(() => audio!.close(), 800); }
    setTimeout(() => { renderer.dispose?.(); renderer.forceContextLoss?.(); box!.remove(); }, 600);
  }
  // l'écran « tournez votre téléphone » passe avant : l'intro attend qu'il disparaisse
  const hidden = () => !!rot && getComputedStyle(rot).display !== 'none';
  let ignoreUntil = 0;
  function press(e?: Event) {
    e?.preventDefault(); if (hidden() || performance.now() < ignoreUntil) return;
    ignoreUntil = performance.now() + 300;
    if (!began) { unlock(); begin(); } else if (!skipped && time < length) jump(); else close();
  }
  box.addEventListener('click', press); addEventListener('keydown', press);
  let waited = 0;
  const loop = (now: number) => {
    if (finished) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    if (hidden()) { if (began && audio?.state === 'running') audio.suspend(); }
    else {
      if (!began) {
        // son déjà autorisé : on démarre ; sinon on attend un toucher
        if (!audio || audio.state === 'running') begin();
        else if ((waited += dt) > .3) hint.textContent = 'Touchez pour commencer';
      } else {
        if (audio?.state === 'suspended') audio.resume().catch(() => {});
        time = audio?.state === 'running' && source ? audio.currentTime - startedAt : time + dt; // image calée sur le son
      }
      if (began) {
        const outro = time - musicEnd, broken = outro - IMPACT;
        if (still && skipped) return close();
        if (outro > 0) hint.textContent = '';
        white.style.opacity = outro > SHOT && outro < SHOT + .2 ? `${(1 - (outro - SHOT) / .2) * .3}` : '0';
        if (broken < 0) intro.frame(skipped ? intro.duration : Math.min(time * SPEED, intro.duration), outro);
        else {
          if (!shards) { // impact : l'image devient du verre, le menu apparaît derrière
            intro.frame(intro.duration, IMPACT);
            const w = box.clientWidth, h = box.clientHeight, sheet = document.createElement('canvas');
            sheet.width = w; sheet.height = h; glass = sheet.getContext('2d')!; shards = makeShatter(snapshot(renderer.domElement, w, h, scenery), w, h);
            renderer.domElement.remove(); scenery.remove(); hint.remove(); box.style.background = 'transparent'; box.prepend(sheet); done();
          }
          glass.clearRect(0, 0, glass.canvas.width, glass.canvas.height); shards(glass, broken);
        }
      }
    }
    if (began && time >= musicEnd + IMPACT + BREAK) return close();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
