// Images des modes de combat : de vraies scènes rendues par le jeu avec ses soldats, une par mode.
import * as THREE from 'three';
import { buildSoldier } from './soldier';
import { box, shape, G } from './world';
import { lit } from './matter';

const BLUE = 0x2f8cff, RED = 0xff3b30, W = 640, H = 340;
type Pose = 'aim' | 'run' | 'guard' | 'cheer';
type Man = [x: number, z: number, yaw: number, team: number, pose: Pose];
type Art = { sky: [number, number]; ground: number; cam: [number, number, number]; look: [number, number, number]; men: Man[]; props?: (g: THREE.Group) => void };

const flag = (g: THREE.Group, x: number, z: number, color: number, h = 3) => { shape(G.cyl, 0x8a9096, x, h / 2, z, .035, h, .035, g); box(x + .42, z, .8, .5, .03, color, h - .55, false, g); };
const sacks = (g: THREE.Group, x: number, z: number, n: number) => { for (let i = 0; i < n; i++) for (let y = 0; y < 2; y++) shape(G.ball, y ? 0x9a8a63 : 0x867752, x + (i - (n - 1) / 2) * .5 + y * .12, .13 + y * .2, z, .3, .13, .2, g); };
const crate = (g: THREE.Group, x: number, z: number, s: number) => { box(x, z, s, s, s, 0x6a5a3a, 0, false, g); box(x, z, s + .03, .07, s + .03, 0x3c3322, s * .5, false, g); };

const ARTS: Record<string, Art> = {
  dm: { sky: [0x3d5878, 0xd9a878], ground: 0x4a473a, cam: [1.1, 1.9, 3.2], look: [-.1, 1.25, 0], men: [[-.35, .3, -.25, BLUE, 'aim'], [1.9, -5, -.4, RED, 'aim']], props: g => { crate(g, -1.9, -1.4, 1); crate(g, 2.6, -3.5, 1.1); } },
  ffa: { sky: [0x2a2440, 0xc4624a], ground: 0x3c3830, cam: [0, 3, 5.6], look: [0, .9, 0], men: [[-2.3, .2, 1.5, BLUE, 'aim'], [2.3, .4, -1.6, RED, 'aim'], [-.9, -2.2, .5, RED, 'guard'], [1.2, -2.4, -.6, BLUE, 'run'], [0, .9, 3.05, RED, 'aim']], props: g => { crate(g, 0, -.7, .8); sacks(g, -2.4, 1.6, 3); } },
  tdm: { sky: [0x35506e, 0xb8c4cc], ground: 0x55524a, cam: [0, 2.1, 5.4], look: [0, 1.05, 0], men: [[-2.2, .5, 1.45, BLUE, 'aim'], [-2.9, -.9, 1.3, BLUE, 'run'], [-1.5, -1.9, 1.2, BLUE, 'aim'], [2.2, .5, -1.45, RED, 'aim'], [2.9, -.9, -1.3, RED, 'run'], [1.5, -1.9, -1.2, RED, 'aim']], props: g => { sacks(g, 0, -1, 2); box(-4.6, -3.4, 2.4, 2.2, 1, 0x38424e, 0, false, g); box(4.6, -3.4, 2.4, 2.2, 1, 0x4e3a36, 0, false, g); } },
  dom: { sky: [0x2c4a52, 0xd8c48a], ground: 0x5a5640, cam: [.4, 2.9, 5], look: [0, 1, 0], men: [[-1.15, .35, -.7, BLUE, 'guard'], [1.2, -.2, .8, BLUE, 'aim'], [.2, -3.8, 0, RED, 'run']], props: g => { shape(G.cyl, 0x2f8cff, 0, .006, 0, 2.1, .01, 2.1, g); shape(G.cyl, 0x5a5640, 0, .012, 0, 1.92, .012, 1.92, g); flag(g, 0, -.5, BLUE); sacks(g, -2.5, -1.2, 3); sacks(g, 2.6, -1, 3); } },
  ctf: { sky: [0x4a3a68, 0xf0a868], ground: 0x4f4a3c, cam: [.2, 1.9, 4.2], look: [0, 1.15, 0], men: [[-.5, .4, .65, BLUE, 'run'], [-2.4, -1.5, .9, BLUE, 'aim'], [2.6, -2.8, -.7, RED, 'run'], [1.6, -4.4, -.4, RED, 'aim']], props: g => { shape(G.cyl, 0x8a9096, -.82, 1.75, .18, .03, 1.5, .03, g); box(-1.25, .18, .82, .52, .03, RED, 1.9, false, g); crate(g, 1.9, -.4, .7); flag(g, 3.4, -4, RED); } },
  surv: { sky: [0x14202e, 0x7a4a3a], ground: 0x3a382e, cam: [-1.3, 2.5, 4.3], look: [.5, .9, -1.6], men: [[-.9, 1, 2.75, BLUE, 'aim'], [.9, .6, -3.05, BLUE, 'aim'], [-2.4, -4.2, .2, RED, 'run'], [-.7, -5.2, 0, RED, 'run'], [.9, -4.4, -.2, RED, 'aim'], [2.4, -5.4, -.4, RED, 'run'], [3.4, -3.6, -.7, RED, 'run'], [.1, -7, 0, RED, 'run']], props: g => { sacks(g, -.9, .1, 3); sacks(g, 1, -.3, 3); crate(g, 2.5, .2, .9); } },
};

function gradient([top, bottom]: [number, number]) {
  const c = Object.assign(document.createElement('canvas'), { width: 2, height: 128 }), x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 100), hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  g.addColorStop(0, hex(top)); g.addColorStop(1, hex(bottom)); x.fillStyle = g; x.fillRect(0, 0, 2, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// rend les six images et les expose à la feuille de style (--art-<mode>)
export function modeArt(renderer: THREE.WebGLRenderer) {
  const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  Object.entries(ARTS).forEach(([id, art], n) => {
    const scene = new THREE.Scene(), sky = gradient(art.sky); scene.background = sky; scene.fog = new THREE.Fog(art.sky[1], 9, 26);
    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3a3325, 1.1)); lit(scene, .45);
    for (const [c, i, x, y, z] of [[0xfff0d6, 2.4, 3, 4, 3], [0x8fb4ff, 1.4, -4, 3, -2]]) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); }
    const g = new THREE.Group(); scene.add(g); box(0, -6, 30, .1, 26, art.ground, -.1, false, g); art.props?.(g);
    art.men.forEach(([x, z, yaw, team, pose], i) => {
      const s = buildSoldier((i + n) % 3, i % 2, scene); s.team(team); s.root.position.set(x, 0, z); s.root.rotation.y = yaw; g.add(s.root);
      if (pose === 'run') { s.legs[0].rotation.x = -.75; s.legs[1].rotation.x = .55; s.knees[0].rotation.x = .45; s.knees[1].rotation.x = 1.05; s.aim.rotation.x = .35; s.up.rotation.x = .16; }
      else if (pose === 'guard') { s.aim.rotation.x = .45; s.legs[0].rotation.z = -.06; s.legs[1].rotation.z = .06; }
      else { s.legs[0].rotation.x = -.18; s.legs[1].rotation.x = .16; s.knees[0].rotation.x = .18; }
    });
    const cam = new THREE.PerspectiveCamera(36, W / H, .1, 60); cam.position.set(...art.cam); cam.lookAt(...art.look);
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
    document.documentElement.style.setProperty(`--art-${id}`, `url(${renderer.domElement.toDataURL('image/jpeg', .82)})`);
    sky.dispose();
  });
  renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false);
}
