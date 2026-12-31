// Effets spéciaux des émotes : objets qui apparaissent, lumières, particules. Purement décoratifs :
// ils n'arrêtent aucune balle, restent autour du soldat et disparaissent avec l'émote.
import * as THREE from 'three';
import type { Fx } from './emotes';
import { puff, fade, pool, halo as hoop } from './glow';
import { merge, solid, as, Part } from './parts';

export type FxFrame = { t: number; k: number; r: THREE.Vector3; l: THREE.Vector3; y: number }; // k : apparition 0..1 ; mains dans le repère du soldat
type Update = (f: FxFrame) => void;

const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(1, 1), gem = new THREE.OctahedronGeometry(1);
const disc = new THREE.CylinderGeometry(1, 1, 1, 20), cone = new THREE.ConeGeometry(1, 1, 10), ring = new THREE.TorusGeometry(1, .05, 6, 40);
const hide = <T extends THREE.Object3D>(o: T) => { o.raycast = () => {}; return o; };
const flat = new Map<string, THREE.MeshBasicMaterial>();
function paint(color: number, opacity = 1, glow = false) {
  const key = `${color}/${opacity}/${glow}`; let m = flat.get(key);
  if (!m) flat.set(key, m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || glow, opacity, blending: glow && opacity < .5 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: opacity >= 1 && !glow, side: THREE.DoubleSide }));
  return m;
}
function mesh(p: THREE.Object3D, g: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, opacity = 1, glow = false) {
  const o = hide(new THREE.Mesh(g, paint(color, opacity, glow))); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o;
}
// objet solide (métal, bois, tissu…) éclairé comme le reste du jeu
const prop = (p: THREE.Object3D, parts: Part[]) => { const o = hide(new THREE.Mesh(merge(parts, false), solid)); o.castShadow = true; p.add(o); return o; };
const group = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const range = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const frac = (v: number) => v - Math.floor(v), sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;

// dessins (notes, cœurs, lettres) tracés à la volée
const drawings = new Map<string, THREE.SpriteMaterial>();
function sprite(p: THREE.Object3D, what: string, color: string) {
  const key = what + color; let m = drawings.get(key);
  if (!m) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
    x.fillStyle = x.strokeStyle = color; x.lineWidth = 6; x.lineCap = 'round';
    const dot = (a: number, b: number) => { x.beginPath(); x.ellipse(a, b, 10, 7.5, -.4, 0, TAU); x.fill(); };
    if (what === 'note') { dot(22, 48); x.beginPath(); x.moveTo(30, 46); x.lineTo(30, 10); x.quadraticCurveTo(48, 14, 50, 30); x.stroke(); }
    else if (what === 'notes') { dot(16, 50); dot(44, 44); x.beginPath(); x.moveTo(24, 48); x.lineTo(24, 14); x.lineTo(52, 8); x.lineTo(52, 42); x.stroke(); }
    else if (what === 'heart') { x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(2, 34, 6, 8, 22, 10); x.bezierCurveTo(28, 10, 32, 16, 32, 20); x.bezierCurveTo(32, 16, 36, 10, 42, 10); x.bezierCurveTo(58, 8, 62, 34, 32, 56); x.fill(); }
    else { x.font = `900 ${what.length > 1 ? 34 : 52}px "Saira Condensed", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = '#000b'; x.strokeText(what, 32, 34); x.fillText(what, 32, 34); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    drawings.set(key, m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  }
  const s = hide(new THREE.Sprite(m)); p.add(s); return s;
}
// particules qui montent d'un point en s'écartant
function rising(items: THREE.Object3D[], t: number, from: THREE.Vector3 | [number, number, number], rate: number, height: number, spread: number, size: number) {
  const [x, y, z] = Array.isArray(from) ? from : [from.x, from.y, from.z];
  items.forEach((o, i) => {
    const q = frac(t * rate + i / items.length), a = i * 2.4;
    o.position.set(x + cos(a) * spread * (.3 + q) + sin(t * 3 + i) * .05, y + q * height, z + sin(a) * spread * (.3 + q));
    o.scale.setScalar(size * Math.min(1, q * 6) * (1 - q * q * .7)); o.visible = t * rate + i / items.length >= 1 || q > .02;
  });
}
const confetti = (g: THREE.Object3D, n: number, colors: number[], sx: number, sy: number) => range(n, i => mesh(g, box, colors[i % colors.length], 0, 0, 0, sx, sy, .004));
function falling(items: THREE.Mesh[], t: number, top: number, spread: number, rate: number) {
  items.forEach((o, i) => {
    const q = frac(t * rate + i * .618), a = i * 2.4;
    o.position.set(cos(a) * spread * (.35 + frac(i * .37)) + sin(t * 4 + i) * .08, top * (1 - q) + .03, sin(a) * spread * (.35 + frac(i * .71)));
    o.rotation.set(t * 4 + i, t * 3 + i * 2, i);
  });
}
// trait brisé entre deux points (éclair, arc électrique)
const UP = new THREE.Vector3(0, 1, 0);
function segment(o: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, w: number) {
  const d = b.clone().sub(a), len = d.length(); o.position.copy(a).addScaledVector(d, .5); o.scale.set(w, len, w); o.quaternion.setFromUnitVectors(UP, d.divideScalar(len || 1));
}
// plume : hampe fine, vexille arrondi, longueur 1 le long de +x
const quill = (() => {
  const f = new THREE.Shape(); f.moveTo(0, 0); f.bezierCurveTo(.2, .5, .75, .62, .95, .3); f.quadraticCurveTo(1.04, .04, .97, -.14); f.bezierCurveTo(.75, -.5, .25, -.38, 0, 0);
  return new THREE.ShapeGeometry(f, 8);
})();
// aile : bras osseux qui monte puis descend, trois rangées de plumes, repliée puis déployée
function wings(g: THREE.Object3D, inner: number, outer: number) {
  const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
  const sides = [-1, 1].map(side => {
    const root = group(g, side * .08, 1.36, -.21);
    const rows = [
      { n: 13, color: outer, len: (u: number) => .34 + u * .52, wide: .17, z: -.03, drop: 0 },
      { n: 11, color: inner, len: (u: number) => .24 + sin(u * 2.6) * .14, wide: .19, z: -.012, drop: .015 },
      { n: 9, color: tone(inner, .93), len: (u: number) => .13 + sin(u * 3) * .07, wide: .2, z: .006, drop: .03 },
    ];
    const feathers = rows.flatMap(row => range(row.n, i => {
      const u = i / (row.n - 1), f = group(root), len = row.len(u);
      // armature de l'aile
      const x = .06 + u * .78, y = sin(u * 2.3) * .42 - row.drop;
      const vane = mesh(f, quill, i % 2 ? row.color : tone(row.color, .9), 0, 0, 0, len * side, len * row.wide / .55, 1, .92, true);
      mesh(f, box, tone(row.color, .72), side * len * .42, 0, .004, len * .8, .006, .002, .9, true);
      return { f, vane, x, y, z: row.z - i * .002, angle: -1.55 + u * 1.45 + (row.n < 13 ? .06 : 0), u };
    }));
    return { side, root, feathers };
  });
  return (t: number, open: number) => sides.forEach(w => {
    const flap = sin(t * 3.4) * .1;
    w.root.rotation.y = w.side * (.18 + (1 - open) * 1.15 + flap * .7);
    w.feathers.forEach(q => {
      q.f.position.set(w.side * q.x * (.35 + .65 * open), q.y * open + flap * q.u * .35, q.z);
      // vers le bas près du dos, vers l'extérieur en bout d'aile
      const down = -1.55 + (q.angle + 1.55) * open + flap * q.u;
      q.f.rotation.z = w.side * down; q.f.scale.setScalar(.45 + .55 * open);
    });
  });
}

const BUILD: Record<Fx, (g: THREE.Group) => Update> = {
  dj(g) {
    const desk = group(g, 0, 0, .56);
    const metal = as('metal', 0x23262e), dark = as('rubber', 0x101115), rim = as('metal', 0x9aa1ad);
    prop(desk, [['box', metal, 0, .93, 0, .98, .1, .42], ['box', dark, 0, .45, .14, .92, .86, .04], ['box', rim, 0, .985, .2, .99, .016, .024], ['box', metal, -.47, .45, 0, .045, .9, .36], ['box', metal, .47, .45, 0, .045, .9, .36]]);
    const woofers = [-1, 1].map(side => {
      const box3 = group(desk, side * .86, 0, -.06);
      prop(box3, [['box', dark, 0, .55, 0, .44, 1.1, .36], ['box', metal, 0, 1.12, 0, .46, .04, .38], ['ring', rim, 0, .38, .19, .15, .15, .06], ['ring', rim, 0, .82, .19, .085, .085, .05]]);
      return [mesh(box3, ball, 0x3a3f4a, 0, .38, .175, .11, .11, .045), mesh(box3, ball, 0x3a3f4a, 0, .82, .175, .06, .06, .03)];
    });
    const lasers = range(8, i => mesh(g, box, [0x35e0ff, 0xff3fb4, 0x8cff66, 0xffd23f][i % 4], 0, 0, 0, .006, 3.4, .006, .3, true));
    const spots = [0x35e0ff, 0xff3fb4].map(c => { const m = mesh(g, cone, c, 0, 0, -.2, .55, 3, .55, .07, true); return m; });
    const floor = [0x35e0ff, 0xff3fb4, 0xffd23f].map(c => pool(g, c));
    const lamps = range(7, i => mesh(desk, box, [0x35e0ff, 0xff3fb4, 0xffd23f][i % 3], -.36 + i * .12, .66, .17, .07, .5, .02, .85, true));
    const discs = [-.29, .29].map(x => { const d = group(desk, x, .99, 0); mesh(d, disc, 0x08080a, 0, 0, 0, .17, .016, .17); mesh(d, disc, 0xff3fb4, 0, .012, 0, .055, .006, .055); mesh(d, box, 0xe8e8f0, .11, .012, 0, .07, .006, .014); return d; });
    mesh(desk, box, 0x35e0ff, 0, .99, -.08, .1, .012, .03); mesh(desk, box, 0xffd23f, 0, .99, .08, .1, .012, .03);
    const notes = range(11, i => sprite(g, i % 3 ? 'note' : 'notes', ['#35e0ff', '#ff3fb4', '#ffd23f', '#8cff66'][i % 4]));
    return ({ t, k, y }) => {
      desk.scale.set(1, k, 1);
      const thump = Math.max(0, sin(t * 13)) ** 4;
      woofers.forEach(w => w.forEach(c => c.position.z = .175 + thump * .03));
      lasers.forEach((l, i) => { const side = i < 4 ? -1 : 1, a = side * (.35 + (i % 4) * .2) + sin(t * 2.3 + i) * .28; l.visible = k > .6; l.position.set(side * .5 + sin(a) * 1.7, 1 + cos(a) * 1.7, -.3); l.rotation.z = -a; });
      spots.forEach((m, i) => { const a = sin(t * 1.9 + i * 3) * .5; m.position.set((i ? 1 : -1) * .75 - sin(a) * 1.3, 2.3 - y, -.2); m.rotation.z = a + (i ? .25 : -.25); m.scale.set(.55 * k, 3, .55 * k); });
      floor.forEach((f, i) => { const a = t * 2 + i * TAU / 3; f.position.set(cos(a) * .9, .03 + i * .004 - y, sin(a) * .9); f.scale.setScalar((1.5 + thump * .6) * k); });
      discs.forEach((d, i) => d.rotation.y = i ? -t * 5 + sin(t * 14) * .7 : t * 4);
      lamps.forEach((l, i) => { const h = .12 + Math.abs(sin(t * (5 + i % 3) + i)) * .42; l.scale.y = h; l.position.y = .42 + h / 2; });
      rising(notes, t, [0, 1.15, .42], .42, 1.35, .75, .2 * k);
    };
  },
  guitar(g) {
    const axe = group(g);
    const body = as('metal', 0x8c1f1a), burst = as('metal', 0x3a0e0c), neck = as('wood', 0x8a5a2e), board = as('wood', 0x2a1a0e), chrome = as('metal', 0xd0d6de), plate = as('plaster', 0xe8e2d0);
    const parts: Part[] = [['cyl', burst, 0, 0, 0, .19, .045, .17, Math.PI / 2], ['cyl', body, 0, 0, .004, .165, .048, .148, Math.PI / 2], ['cyl', burst, .15, .03, 0, .12, .045, .12, Math.PI / 2], ['cyl', body, .15, .03, .004, .1, .048, .1, Math.PI / 2],
      ['box', plate, .03, -.035, .03, .19, .09, .006], ['box', chrome, -.07, 0, .035, .035, .09, .012], ['box', board, .06, 0, .035, .045, .07, .016], ['box', board, .13, 0, .035, .045, .07, .016],
      ['box', neck, .44, 0, .012, .5, .058, .03], ['box', board, .42, 0, .032, .48, .05, .012], ['box', neck, .74, .018, .012, .15, .085, .024]];
    for (let i = 0; i < 12; i++) parts.push(['box', chrome, .21 + i * .038, 0, .039, .004, .05, .003]);
    for (let i = 0; i < 6; i++) parts.push(['box', chrome, -.07 + .4, -.018 + i * .0072, .046, .8, .0018, .0018], ['cyl', chrome, .695 + (i % 3) * .042, i < 3 ? .072 : -.036, .012, .009, .028, .009]);
    prop(axe, parts);
    for (const [x, y, z, k] of [[-.12, -.08, .035, .016], [-.07, -.1, .035, .016]]) mesh(axe, ball, 0xf2d27a, x, y, z, k);
    const amp = group(g, -.72, 0, -.1), tolex = as('rubber', 0x14151a);
    prop(amp, [['box', tolex, 0, .3, 0, .5, .6, .3], ['box', tolex, 0, .74, 0, .5, .24, .28], ['box', as('fabric', 0x3a3630), 0, .28, .152, .44, .48, .008], ['box', as('metal', 0xc9a24a), 0, .72, .143, .44, .09, .008], ['ring', chrome, -.11, .39, .158, .085, .085, .03], ['ring', chrome, .11, .39, .158, .085, .085, .03], ['ring', chrome, -.11, .17, .158, .085, .085, .03], ['ring', chrome, .11, .17, .158, .085, .085, .03]]);
    const waves = range(3, () => hoop(g, 0x35e0ff, .8)), light = pool(g, 0x35e0ff);
    const notes = range(9, i => sprite(g, i % 2 ? 'note' : 'notes', i % 3 ? '#35e0ff' : '#ff3fb4'));
    return ({ t, k, r, y }) => {
      axe.position.set(r.x + .06, r.y + .02, r.z); axe.rotation.z = .42; axe.scale.setScalar(k); amp.scale.setScalar(k);
      waves.forEach((w, i) => { const q = frac(t * 1.3 + i / 3); w.position.set(-.72, .4, .1); w.rotation.x = Math.PI / 2; w.scale.setScalar(.1 + q * .55); (w.material as THREE.MeshBasicMaterial).opacity = (1 - q) * .7 * k; });
      light.position.set(0, .03 - y, 0); light.scale.setScalar(2.4 * k); rising(notes, t, [.25, 1.3, .35], .55, 1.1, .55, .18 * k); };
  },
  drums(g) {
    const kit = group(g);
    const chrome = as('metal', 0xaab2bd), skinHead = as('plaster', 0xf2ead8);
    for (const [x, y, z, rad, c] of [[-.3, .9, .44, .16, 0xb3261e], [.26, .9, .46, .16, 0xb3261e], [0, .42, .62, .32, 0x2b4f8c], [.55, .72, .3, .18, 0x56603c]]) {
      const big = rad > .3, depth = rad < .3 ? .16 : .26, shell: Part[] = [['cyl', as('metal', c), 0, 0, 0, rad, depth, rad], ['cyl', skinHead, 0, depth / 2 + .004, 0, rad * .95, .012, rad * .95],
        ['ring', chrome, 0, depth / 2, 0, rad, rad, .16, Math.PI / 2], ['ring', chrome, 0, -depth / 2, 0, rad, rad, .16, Math.PI / 2]];
      for (let i = 0; i < 6; i++) shell.push(['box', chrome, cos(i * TAU / 6) * rad * 1.02, 0, sin(i * TAU / 6) * rad * 1.02, .022, depth * .7, .022]);
      const drum = prop(kit, shell); drum.position.set(x, y, z); if (big) drum.rotation.x = Math.PI / 2;
      if (!big) prop(kit, [['cyl', chrome, x, (y - .08) / 2, z, .018, y - .08, .018]]);
    }
    const plates = [[-.62, 1.3, .34], [.66, 1.24, .4]].map(([x, y, z]) => { prop(kit, [['cyl', chrome, x, y / 2, z, .015, y, .015], ['box', chrome, x, .02, z, .42, .03, .04], ['box', chrome, x, .02, z, .04, .03, .42]]); const c = prop(kit, [['cyl', as('metal', 0xd8a93a), 0, 0, 0, .21, .01, .21], ['ball', as('metal', 0xd8a93a), 0, .012, 0, .03, .014, .03]]); c.position.set(x, y, z); return c; });
    const hit = [0, 1].map(() => puff(g, 'spark', 0xffe6a0, .2)), stage = pool(g, 0xff8a45);
    const sticks = [0, 1].map(() => mesh(g, box, 0xe0b877, 0, 0, 0, .025, .025, .34));
    const notes = range(8, i => sprite(g, i % 2 ? 'note' : 'notes', i % 2 ? '#ffd23f' : '#ff7a45'));
    return ({ t, k, r, l, y }) => {
      kit.scale.setScalar(k); stage.position.set(0, .03 - y, .4); stage.scale.setScalar(2 * k * (.85 + Math.max(0, sin(t * 11)) ** 3 * .3));
      hit.forEach((h, i) => { const q = frac(t * 2.7 + i * .5); h.position.copy([r, l][i]); h.position.z += .34; h.position.y -= .05; h.scale.setScalar(.12 + q * .25); fade(h, (1 - q * 3) * k); });
      plates.forEach((p, i) => p.rotation.z = sin(t * 23 + i * 2) * .18);
      [r, l].forEach((h, i) => { sticks[i].position.set(h.x, h.y, h.z + .16); sticks[i].rotation.x = h.y > 1.6 ? -1.2 : .15; });
      rising(notes, t, [0, 1.25, .6], .5, 1, .8, .17 * k);
    };
  },
  angel(g) {
    const flap = wings(g, 0xfff6d8, 0x9fd8ff);
    const halo = mesh(g, ring, 0xffe27a, 0, 2.05, 0, .2, .2, .3, 1, true); halo.rotation.x = Math.PI / 2;
    const beam = mesh(g, cone, 0xfff3c4, 0, 1.6, 0, .75, 3.2, .75, .09, true);
    const motes = range(16, () => mesh(g, gem, 0xfff1b8, 0, 0, 0, .02, .02, .02, .9, true));
    const glory = puff(g, 'glow', 0xffe9b0, 2.4, .5), crownGlow = puff(g, 'glow', 0xffd866, .7, .8), light = pool(g, 0xffdf8a);
    const feathers = range(14, () => mesh(g, gem, 0xfffdf2, 0, 0, 0, .025, .11, .004, .95)), twinkle = range(18, () => puff(g, 'spark', 0xfff4c8, .1));
    return ({ t, k, y }) => {
      glory.position.set(0, 1.45, -.45); fade(glory, (.45 + sin(t * 2) * .08) * k); crownGlow.position.set(0, 2.03, 0); fade(crownGlow, .7 * k); light.position.set(0, .03 - y, 0); light.scale.setScalar(2.8 * k);
      feathers.forEach((f, i) => { const q = frac(t * .24 + i * .618), a = i * 2.4; f.visible = k > .6; f.position.set(cos(a) * (.5 + frac(i * .37) * .5) + sin(t * 2 + i) * .15, 2.3 * (1 - q) + .04 - y, sin(a) * (.4 + frac(i * .71) * .4)); f.rotation.set(sin(t * 2.5 + i) * .9, t + i, 1.2 + sin(t * 3 + i) * .5); });
      twinkle.forEach((s, i) => { const q = frac(t * .5 + i * .618), a = i * 2.4 + t * .4; s.position.set(cos(a) * (.55 + frac(i * .37) * .4), .2 + q * 2.1 - y, sin(a) * .6); fade(s, Math.sin(q * Math.PI) * k); });
      flap(t, k); halo.scale.set(.2 * k, .2 * k, .3); halo.position.y = 2.02 + sin(t * 3) * .02; beam.scale.set(.75 * k, 3.2, .75 * k); beam.position.y = 1.6 - y;
      rising(motes, t, [0, .1 - y, 0], .3, 2.2, .65, .024 * k);
    };
  },
  phoenix(g) {
    const flap = wings(g, 0xffd23f, 0xff4b1f);
    const flames = range(26, i => mesh(g, gem, [0xffd23f, 0xff8a1f, 0xff4b1f][i % 3], 0, 0, 0, .04, .07, .04, .85, true));
    const ringFire = hoop(g, 0xff6a1f);
    const blaze = range(44, i => puff(g, 'flame', [0xffd23f, 0xff8a1f, 0xff3b12][i % 3], .3)), embers = range(30, i => puff(g, 'spark', i % 2 ? 0xffc24a : 0xff6a1f, .07));
    const soot = range(9, () => puff(g, 'smoke', 0x2e2724, .4, .35)), heart = puff(g, 'glow', 0xff7a18, 2.2, .35), light = pool(g, 0xff6a1a);
    return ({ t, k, y }) => {
      const open = THREE.MathUtils.smoothstep(t, 1.6, 2.4) * (1 - THREE.MathUtils.smoothstep(t, 5.6, 6.6));
      flap(t * 1.4, open); ringFire.scale.setScalar(.35 + open * .65 + sin(t * 9) * .02); ringFire.rotation.y = t * 1.7; ringFire.position.y = .05 - y;
      rising(flames, t, [0, .05 - y, 0], .7, 1.1 + open * .9, .55, .045 * Math.max(open, Math.min(1, t)));
      const power = Math.max(open, Math.min(1, t) * .6) * k;
      blaze.forEach((f, i) => { const q = frac(t * (.9 + (i % 4) * .12) + i * .618), a = i * 2.4, rad = (.32 + open * .38) * (1 - q * .45); f.position.set(cos(a) * rad + sin(t * 5 + i) * .04, .08 - y + q * (.75 + open * .5), sin(a) * rad - .06); f.scale.setScalar((.38 - q * .24) * (.7 + open * .5)); fade(f, Math.sin(q * Math.PI) * power * .9); });
      embers.forEach((e, i) => { const q = frac(t * .55 + i * .618), a = i * 2.4 + q * 3, rad = .25 + frac(i * .37) * .8; e.position.set(cos(a) * rad, q * 2.7 - y, sin(a) * rad); fade(e, (1 - q) * power); });
      soot.forEach((m, i) => { const q = frac(t * .33 + i / 9); m.position.set(cos(i * 2.4) * .35, 1.5 + q * 1.5 - y, sin(i * 2.4) * .3 - .2); m.scale.setScalar(.3 + q * .7); fade(m, Math.sin(q * Math.PI) * .3 * open); });
      heart.position.set(0, 1.25, -.35); heart.scale.setScalar(1.4 + open * 1.4 + sin(t * 11) * .08); fade(heart, .42 * power);
      light.position.set(0, .03 - y, 0); light.scale.setScalar((2.2 + open * 2.2 + sin(t * 13) * .12) * power);
    };
  },
  fireball(g) {
    const shots = range(9, () => {
      const s = group(g);
      const core = puff(s, 'glow', 0xfff6cf, .26), halo = puff(s, 'glow', 0xff7a18, .62, .8);
      const fire = range(9, i => puff(s, 'flame', [0xffd23f, 0xff8a1f, 0xff3b12][i % 3], .2));
      const smoke = range(5, () => puff(s, 'smoke', 0x3b3330, .2, .4));
      return { s, core, halo, fire, smoke };
    });
    const hands = [0, 1].map(() => range(7, i => puff(g, i ? 'flame' : 'glow', [0xffb13f, 0xffd23f, 0xff5a14][i % 3], .14)));
    const light = pool(g, 0xff7a20);
    // instants des directs (main droite puis gauche), puis la grosse boule à deux mains
    const at = [.53, .88, 1.23, 1.58, 1.93, 2.28, 2.63, 3.15];
    return ({ t, k, r, l, y }) => {
      [r, l].forEach((h, i) => hands[i].forEach((f, n) => { const q = frac(t * 2.6 + n / 7); f.position.set(h.x + sin(n * 2.4 + t * 6) * .05, h.y + q * .2, h.z + cos(n * 2.4) * .05); f.scale.setScalar(n ? .16 * (1 - q * .7) : .34); fade(f, (n ? 1 - q : .7) * k); }));
      let lit = .35;
      shots.forEach(({ s, core, halo, fire, smoke }, i) => {
        const start = at[i], life = start === 3.15 ? 1.1 : .55, q = (t - start) / life;
        s.visible = start !== undefined && q >= 0 && q < 1; if (!s.visible) return;
        const big = start === 3.15, side = big ? 0 : i % 2 ? .2 : -.2, size = big ? 2.4 : 1;
        // la boule quitte le poing, ralentit puis éclate à moins de deux mètres
        s.position.set(side * (1 - q * .4), 1.3, .55 + (1 - (1 - q) ** 2) * (big ? 1.15 : .95));
        const burst = THREE.MathUtils.smoothstep(q, .72, 1);
        core.scale.setScalar(.26 * size * (1 + burst * 2.4)); fade(core, 1 - burst);
        halo.scale.setScalar(.62 * size * (1 + burst * 1.8)); fade(halo, .8 * (1 - burst * burst));
        fire.forEach((f, n) => {
          const a = n * 2.4 + t * 9, back = frac(t * 7 + n / 9);
          f.position.set(cos(a) * (.05 + burst * .35) * size, sin(a) * (.05 + burst * .35) * size + back * .05, -back * .42 * size * (1 - burst));
          f.scale.setScalar(.22 * size * (1 - back * .65)); fade(f, (1 - back) * (1 - burst * .6));
        });
        smoke.forEach((m, n) => { const w = frac(t * 1.8 + n / 5); m.position.set(sin(n * 3) * .06, w * .28, -.15 - w * .6 * size); m.scale.setScalar((.1 + w * .3) * size); fade(m, .42 * (1 - w)); });
        lit = Math.max(lit, (big ? 1 : .7) * (1 - q * .5));
      });
      light.position.set(0, .03 - y, .7); light.scale.setScalar(3.2 * lit * k);
    };
  },
  shockwave(g) {
    const rings = range(3, i => hoop(g, [0x8fd6ff, 0xffffff, 0x4aa8ff][i]));
    const rocks = range(18, i => mesh(g, gem, i % 2 ? 0x8a7a5a : 0x6b5c42, 0, 0, 0, .05));
    const flash = mesh(g, ball, 0xbfe8ff, -.14, .08, .46, .2, .2, .2, .8, true);
    const dust = range(34, i => puff(g, 'smoke', i % 3 ? 0x8d7d63 : 0xb0a288, .3, .6)), sparks = range(20, () => puff(g, 'spark', 0xbfe8ff, .12));
    const burst = puff(g, 'glow', 0x9fd4ff, 1), light = pool(g, 0x7fc0ff);
    const cracks = range(11, i => { const m = mesh(g, box, 0x17120c, 0, 0, 0, .025, .004, .1, .85); m.rotation.y = i * TAU / 11 + frac(i * .37); return m; });
    return ({ t, k, y }) => {
      const s = t - 1.08, grown = THREE.MathUtils.smoothstep(s, 0, .16);
      cracks.forEach((m, i) => { const len = (.45 + frac(i * .618) * .75) * grown, a = m.rotation.y; m.visible = s > 0 && k > .1; m.scale.set(.028 * k, .004, len); m.position.set(-.14 + sin(a) * len / 2, .012 - y, .46 + cos(a) * len / 2); });
      dust.forEach((d, i) => { const q = (s - frac(i * .37) * .12) / 1.5, a = i * 2.4, far = (1 - (1 - Math.max(0, q)) ** 3) * (.9 + frac(i * .618) * 1.1); d.position.set(-.14 + cos(a) * far, .1 - y + q * (.15 + frac(i * .71) * .55), .46 + sin(a) * far); d.scale.setScalar(.25 + q * .75); fade(d, q > 0 && q < 1 ? .7 * (1 - q) * k : 0); });
      sparks.forEach((e, i) => { const q = s / .6, a = i * 2.4; e.position.set(-.14 + cos(a) * q * (1.2 + frac(i * .37)), .1 - y + q * (1.3 * frac(i * .71)) - q * q * .8, .46 + sin(a) * q * (1.2 + frac(i * .37))); fade(e, q > 0 && q < 1 ? 1 - q : 0); });
      burst.position.set(-.14, .3 - y, .5); burst.scale.setScalar(.4 + Math.max(0, s) * 9); fade(burst, s > 0 && s < .35 ? 1 - s / .35 : 0);
      light.position.set(-.14, .03 - y, .46); light.scale.setScalar(1 + Math.max(0, s) * 5); light.visible = s > 0 && s < .8; (light.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - s / .8);
      rings.forEach((m, i) => { const q = (s - i * .18) / .85; m.visible = q > 0 && q < 1; m.position.set(-.14, .05 - y + i * .012, .46); if (m.visible) { m.scale.setScalar(.2 + q * 2.4); (m.material as THREE.MeshBasicMaterial).opacity = 1 - q; } });
      flash.visible = s > 0 && s < .3; flash.position.y = .08 - y; flash.scale.setScalar(.12 + s * 1.2);
      rocks.forEach((o, i) => { const a = i * 2.4, v = 1.1 + frac(i * .37) * 1.3, h = s * (2.2 + frac(i * .71) * 1.6) - s * s * 4.5; o.visible = s > 0 && h > -.02; o.position.set(cos(a) * v * s - .14, h - y + .03, .46 + sin(a) * v * s); o.rotation.set(s * 9 + i, s * 7, 0); });
    };
  },
  storm(g) {
    const bolts = range(4, i => range(6, () => mesh(g, box, i % 2 ? 0xbfe8ff : 0x8fb8ff, 0, 0, 0, .02, .1, .02, 1, true)));
    const arc = range(5, () => mesh(g, box, 0xffffff, 0, 0, 0, .012, .1, .012, 1, true));
    const clouds = range(7, i => mesh(g, ball, i % 2 ? 0x3a4152 : 0x4b5468, cos(i * .9) * .5, 2.75 + sin(i * 2) * .07, sin(i * .9) * .3, .28, .17, .26));
    const ground = hoop(g, 0x8fb8ff, .9);
    const rnd = (n: number) => frac(sin(n * 91.7) * 43758.5) - .5;
    const mist = range(14, i => puff(g, 'smoke', i % 2 ? 0x454d60 : 0x5a6478, .7, .65)), strikes = bolts.map(() => ({ top: puff(g, 'glow', 0xaecbff, .9), foot: puff(g, 'glow', 0xaecbff, .6) }));
    const light = pool(g, 0x6f8fff), charge = [0, 1].map(() => puff(g, 'glow', 0x9fc4ff, .4));
    const jag = (list: THREE.Mesh[], a: THREE.Vector3, b: THREE.Vector3, seed: number, amp: number, w: number) => {
      let prev = a.clone();
      list.forEach((o, i) => { const p = a.clone().lerp(b, (i + 1) / list.length); if (i < list.length - 1) p.add(new THREE.Vector3(rnd(seed + i) * amp, rnd(seed + i + 7) * amp * .4, rnd(seed + i + 13) * amp)); segment(o, prev, p, w); prev = p; });
    };
    return ({ t, k, r, l, y }) => {
      clouds.forEach(c => c.scale.set(.28 * k, .17 * k, .26 * k));
      mist.forEach((m, i) => { const a = i * 2.4 + t * .35, rad = .15 + frac(i * .37) * .55; m.position.set(cos(a) * rad, 2.75 + sin(t + i) * .06, sin(a) * rad * .6); m.scale.setScalar(.55 + frac(i * .618) * .4); fade(m, .7 * k); });
      charge.forEach((c, i) => { c.position.copy(i ? l : r); c.scale.setScalar(.3 + Math.abs(sin(t * 23 + i)) * .22); fade(c, .85 * k); });
      let flash = 0;
      bolts.forEach((bolt, i) => {
        const beat = Math.floor(t * 9 + i * 1.7), on = k > .8 && (beat + i) % 3 === 0, a = beat * 2.4 + i * 1.6;
        bolt.forEach(o => o.visible = on);
        const s = strikes[i]; fade(s.top, on ? .9 : 0); fade(s.foot, on ? .9 : 0);
        if (on) { flash++; s.top.position.set(cos(a) * .3, 2.65, sin(a) * .2); if (i < 2) s.foot.position.copy(i ? l : r); else s.foot.position.set(cos(a) * .85, .08 - y, sin(a) * .85); }
        if (on) jag(bolt, new THREE.Vector3(cos(a) * .3, 2.65, sin(a) * .2), i < 2 ? (i ? l : r).clone() : new THREE.Vector3(cos(a) * .85, .05, sin(a) * .85), beat * 13 + i, .3, .02);
      });
      jag(arc, r, l, Math.floor(t * 17), .2, .01); arc.forEach(o => o.visible = k > .9);
      light.position.set(0, .03 - y, 0); light.scale.setScalar((1.8 + flash * 1.4) * k);
      ground.scale.setScalar(.95 * k + sin(t * 30) * .015); ground.position.y = .05 - y; ground.rotation.y = -t * 3;
    };
  },
  aura(g) {
    const orbs = range(6, i => mesh(g, ball, [0x7ef0c0, 0x8fd6ff, 0xd7a8ff][i % 3], 0, 0, 0, .06, .06, .06, .95, true));
    const rings = range(2, i => hoop(g, i ? 0x8fd6ff : 0x7ef0c0, .75));
    const motes = range(14, () => mesh(g, gem, 0xc8fff0, 0, 0, 0, .015, .015, .015, .8, true));
    return ({ t, k, y }) => {
      orbs.forEach((o, i) => { const a = t * 1.7 + i * TAU / 6; o.position.set(cos(a) * .78, 1.15 + sin(t * 2.2 + i) * .3 - y * .5, sin(a) * .78); o.scale.setScalar(.055 * k); });
      rings.forEach((m, i) => { m.position.y = .08 + i * .22 - y; m.rotation.y = t * (i ? -1.2 : .9); m.scale.setScalar((.72 + i * .18 + sin(t * 2 + i * 3) * .05) * k); });
      rising(motes, t, [0, -y, 0], .28, 1.9, .55, .018 * k);
    };
  },
  fireworks(g) {
    const colors = [0xff4b6e, 0xffd23f, 0x35e0ff, 0x8cff66, 0xd78bff];
    const shots = range(6, i => ({ rocket: mesh(g, gem, 0xfff1b8, 0, 0, 0, .025, .08, .025, 1, true), sparks: range(22, () => mesh(g, gem, colors[i % 5], 0, 0, 0, .03, .03, .03, 1, true)), flash: puff(g, 'glow', colors[i % 5], 1), glints: range(22, () => puff(g, 'spark', colors[i % 5], .14)), trail: range(6, () => puff(g, 'glow', 0xffd9a0, .08)), smoke: range(4, () => puff(g, 'smoke', 0x8a8f99, .3, .3)), x: [-.8, .8, -.35, .55, -.9, .9][i], y: 2.7 + (i % 3) * .22, at: .6 + i * .8 + (i > 3 ? -.45 : 0) }));
    const light = pool(g, 0xffffff);
    return ({ t, y }) => { let glow = 0; light.visible = false; shots.forEach(s => {
      const up = (t - s.at) / .55, burst = (t - s.at - .55) / .95;
      s.trail.forEach((o, n) => { const q = up - n * .07; o.position.set(s.x * q, 1.9 + (s.y - 1.9) * q, .2); o.scale.setScalar(.13 - n * .017); fade(o, q > 0 && up < 1.3 ? (1 - n / 6) * (1.3 - up) : 0); });
      s.flash.position.set(s.x, s.y, .2); s.flash.scale.setScalar(.6 + Math.max(0, burst) * 3); fade(s.flash, burst >= 0 && burst < .4 ? 1 - burst / .4 : 0);
      s.smoke.forEach((o, n) => { o.position.set(s.x + cos(n * 2.4) * burst * .4, s.y + sin(n * 2.4) * burst * .3, .12); o.scale.setScalar(.3 + burst * .5); fade(o, burst > .15 && burst < 1.6 ? .35 * (1.6 - burst) / 1.45 : 0); });
      if (burst >= 0 && burst < 1 && 1 - burst > glow) { glow = 1 - burst; light.visible = true; light.position.set(s.x, .03 - y, .4); light.scale.setScalar(3.5 * glow); (light.material as THREE.MeshBasicMaterial).color.copy(s.flash.material.color); }
      s.glints.forEach((o, i) => { const a = i * 2.4, b = 1 - 2 * (i + .5) / 22, rad = Math.sqrt(1 - b * b), d = (1 - (1 - burst) ** 3) * .75; o.position.set(s.x + cos(a) * rad * d, s.y + b * d - burst * burst * .35, .2 + sin(a) * rad * d); fade(o, burst >= 0 && burst < 1 ? (1 - burst) * (.6 + .4 * sin(t * 40 + i)) : 0); });
      s.rocket.visible = up >= 0 && up < 1; s.rocket.position.set(s.x * up, 1.9 + (s.y - 1.9) * up, .2);
      s.sparks.forEach((o, i) => { o.visible = burst >= 0 && burst < 1; if (!o.visible) return; const a = i * 2.4, b = 1 - 2 * (i + .5) / 22, rad = Math.sqrt(1 - b * b), d = (1 - (1 - burst) ** 3) * .75; o.position.set(s.x + cos(a) * rad * d, s.y + b * d - burst * burst * .35, .2 + sin(a) * rad * d); o.scale.setScalar(.035 * (1 - burst * burst)); });
    }); };
  },
  trophy(g) {
    const cup = group(g);
    const gold = as('metal', 0xe6b32e), deep = as('metal', 0xb3871c), wood = as('wood', 0x4a3218);
    prop(cup, [['cyl', gold, 0, .22, 0, .125, .14, .125], ['ball', gold, 0, .15, 0, .125, .065, .125], ['ring', deep, 0, .29, 0, .128, .128, .2, Math.PI / 2], ['cyl', deep, 0, .07, 0, .025, .08, .025], ['ball', gold, 0, .085, 0, .038, .018, .038],
      ['cyl', deep, 0, .025, 0, .075, .03, .075], ['box', wood, 0, -.025, 0, .18, .07, .18], ['box', gold, 0, -.025, .092, .09, .032, .006], ['ring', gold, -.14, .2, 0, .055, .055, .2], ['ring', gold, .14, .2, 0, .055, .055, .2]]);
    const shine = mesh(cup, gem, 0xffffff, .07, .28, .11, .03, .03, .03, 1, true);
    const bits = confetti(g, 46, [0xff4b6e, 0xffd23f, 0x35e0ff, 0x8cff66, 0xd78bff], .05, .028);
    return ({ t, k, r, l }) => { cup.position.copy(r).add(l).multiplyScalar(.5); cup.scale.setScalar(k); shine.scale.setScalar(.015 + Math.max(0, sin(t * 7)) * .035); falling(bits, t, 2.8 * k, .95, .34); bits.forEach(b => b.visible = t > 1.4 && k > .5); };
  },
  crown(g) {
    const crown = group(g);
    const gold = as('metal', 0xf0bc36), trim = as('metal', 0xc08f1c);
    const parts: Part[] = [['ring', trim, 0, -.03, 0, .162, .162, .11, Math.PI / 2], ['ring', trim, 0, .04, 0, .162, .162, .08, Math.PI / 2]];
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; parts.push(['box', gold, cos(a) * .161, .005, sin(a) * .161, .012, .075, .046, 0, -a]); }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8, high = i % 2 ? .07 : .115; parts.push(['cone', gold, cos(a) * .16, .04 + high / 2, sin(a) * .16, .028, high, .014, 0, -a + Math.PI / 2], ['ball', gold, cos(a) * .16, .048 + high, sin(a) * .16, .014, .014, .014]); }
    prop(crown, parts);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; mesh(crown, gem, i % 2 ? 0xd9263e : 0x2a8fd6, cos(a) * .172, .006, sin(a) * .172, .02, .027, .02); }
    const spark = range(10, () => puff(g, 'spark', 0xfff6cf, .09));
    const beam = mesh(g, cone, 0xffe9a0, 0, 2, 0, .5, 3, .5, .11, true);
    const stars = range(18, () => mesh(g, gem, 0xfff1b8, 0, 0, 0, .02, .05, .02, 1, true));
    return ({ t, k }) => {
      const down = THREE.MathUtils.smoothstep(t, .5, 2.8);
      crown.position.set(0, 3 - down * 1.08, 0); crown.rotation.y = t * (3 - down * 2.6); crown.scale.setScalar(k);
      beam.scale.set(.5 * k, 3, .5 * k);
      spark.forEach((o, i) => { const a = i * 2.4 + crown.rotation.y, tw = Math.max(0, sin(t * 6 + i * 2.1)) ** 6; o.position.set(cos(a) * .17, crown.position.y + (i % 3) * .05, sin(a) * .17); fade(o, tw * k); });
      stars.forEach((s, i) => { const a = i * 2.4 + t, tw = Math.max(0, sin(t * 5 + i * 1.7)); s.position.set(cos(a) * (.45 + frac(i * .37) * .4), .5 + frac(i * .618) * 1.8, sin(a) * (.45 + frac(i * .71) * .3)); s.scale.set(.02 * tw * k, .055 * tw * k, .02 * tw * k); });
    };
  },
  bills(g) {
    const bills = confetti(g, 34, [0x7fbf6a, 0x9ad184, 0x5f9c4f], .13, .065);
    const stack = mesh(g, box, 0x7fbf6a, 0, 0, 0, .13, .05, .08);
    return ({ t, k, l }) => {
      stack.position.copy(l).add(new THREE.Vector3(0, .05, .03)); stack.scale.set(.13 * k, .05 * k, .08 * k);
      bills.forEach((b, i) => { const q = frac(t * .65 + i * .618), spread = frac(i * .37) - .5; b.visible = k > .6 && t * .65 + i * .618 > 1; b.position.set(-.4 - q * (.5 + frac(i * .71) * .6), 1.35 + q * .9 - q * q * 2.2, .5 + q * .5 + spread * .7 * q); b.rotation.set(t * 5 + i, t * 3 + i, sin(t * 4 + i)); });
    };
  },
  hearts(g) {
    const big = sprite(g, 'heart', '#ff5a7a'), small = range(9, i => sprite(g, 'heart', i % 2 ? '#ff8fa8' : '#ff3f66'));
    return ({ t, k, r, l }) => { big.position.copy(r).add(l).multiplyScalar(.5); big.position.z += .08; big.scale.setScalar((.24 + Math.max(0, sin(t * 7)) * .06) * k); rising(small, t, [0, 1.4, .4], .45, 1.15, .45, .15 * k); };
  },
  laugh(g) {
    const words = range(6, i => sprite(g, i % 2 ? 'HA' : 'HA !', i % 3 ? '#ffd23f' : '#ffffff'));
    return ({ t, k }) => rising(words, t, [0, 1.75, .15], .7, .8, .55, .3 * k);
  },
  sleep(g) {
    const zs = range(5, () => sprite(g, 'Z', '#bfe0ff'));
    const bubble = mesh(g, ball, 0xbfe0ff, 0, 0, 0, .06, .06, .06, .45);
    return ({ t, k, y }) => { zs.forEach((z, i) => { const q = frac(t * .4 + i / 5); z.visible = k > .7; z.position.set(.22 + q * .55 + sin(q * 9) * .06, 1.75 + q * .9, .1); z.scale.setScalar((.1 + q * .22) * Math.min(1, (1 - q) * 4)); }); bubble.position.set(.06, 1.6 + y * 0, .27); bubble.scale.setScalar((.035 + Math.max(0, sin(t * 2.4)) * .045) * k); };
  },
  coffee(g) {
    const mug = group(g);
    const enamel = as('metal', 0x66733f), edge = as('metal', 0x2c3022);
    prop(mug, [['cyl', enamel, 0, 0, 0, .06, .12, .06], ['ring', edge, 0, .06, 0, .06, .06, .1, Math.PI / 2], ['cyl', as('rubber', 0x2a170c), 0, .058, 0, .052, .008, .052], ['ring', edge, -.068, 0, 0, .032, .032, .12], ['box', as('plaster', 0xd8d2c0), 0, 0, .06, .04, .045, .004]]);
    const steam = range(12, () => puff(g, 'smoke', 0xf2f2f2, .05, .5));
    return ({ t, k, r }) => {
      mug.position.copy(r).add(new THREE.Vector3(0, .04, .03)); mug.scale.setScalar(k); mug.rotation.x = r.y > 1.45 ? -.6 : 0;
      steam.forEach((s, i) => { const q = frac(t * .45 + i / 12); s.position.set(mug.position.x + sin(q * 7 + i) * .045 * q, mug.position.y + .08 + q * .5, mug.position.z); s.scale.setScalar(.05 + q * .17); fade(s, Math.sin(q * Math.PI) * .55 * k); });
    };
  },
  robot(g) {
    const arcs = range(10, () => mesh(g, box, 0x35e0ff, 0, 0, 0, .012, .1, .012, 1, true));
    const eye = mesh(g, box, 0x35e0ff, 0, 1.68, .17, .22, .035, .01, 1, true);
    return ({ t, k, r, l }) => {
      const step = Math.floor(t * 14);
      arcs.forEach((o, i) => { const h = i < 5 ? r : l, a = step * 1.7 + i * 2.4, from = h.clone(); const to = h.clone().add(new THREE.Vector3(cos(a) * .16, sin(a * 1.3) * .16, sin(a) * .16)); segment(o, from, to, .011); o.visible = k > .5 && (step + i) % 3 === 0; });
      eye.scale.x = .22 * k; eye.position.x = sin(t * 2.6) * .03;
    };
  },
  flag(g) {
    const pole = group(g);
    prop(pole, [['cyl', as('wood', 0x8a6a42), 0, .3, 0, .02, 2.2, .02], ['cyl', as('metal', 0xd8a93a), 0, 1.42, 0, .03, .06, .03], ['ball', as('metal', 0xd8a93a), 0, 1.48, 0, .036, .056, .036], ['cyl', as('metal', 0x8c929b), 0, -.8, 0, .028, .08, .028]]);
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 144; const x = canvas.getContext('2d')!;
    x.fillStyle = '#5c6a37'; x.fillRect(0, 0, 256, 144); x.fillStyle = '#3f4a26'; x.fillRect(0, 0, 256, 16); x.fillRect(0, 128, 256, 16);
    x.strokeStyle = '#d9b347'; x.lineWidth = 4; x.strokeRect(9, 24, 238, 96);
    x.fillStyle = '#f0ca55'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 17 : 40; x.lineTo(128 + cos(a) * rad, 74 + sin(a) * rad); } x.fill();
    for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? '#ffffff12' : '#00000022'; x.fillRect((i * 97) % 256, (i * 61) % 144, 3, 1); }
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    const sheet = new THREE.PlaneGeometry(1.02, .6, 22, 8).translate(.51, 0, 0), rest = sheet.attributes.position.array.slice();
    const cloth = hide(new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .85 }))); cloth.position.set(.02, 1.08, 0); cloth.castShadow = true; pole.add(cloth);
    return ({ t, k, r }) => {
      pole.position.set(r.x, r.y - .2, r.z + .02); pole.scale.setScalar(k);
      const p = sheet.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = rest[i * 3] / 1.02, v = rest[i * 3 + 1]; p.setXYZ(i, rest[i * 3] * (1 - .05 * u), v - u * u * .11 + sin(t * 5 - u * 7) * .012 * u, sin(t * 7 - u * 8 + v * 3) * .12 * u); }
      p.needsUpdate = true; sheet.computeVertexNormals();
    };
  },
  cloud(g) {
    const cloud = group(g, 0, 2.3, 0);
    for (const [x, y, z, s] of [[-.25, 0, 0, .18], [0, .07, 0, .24], [.25, 0, 0, .19], [.1, -.02, .14, .16], [-.1, -.02, -.14, .16]]) mesh(cloud, ball, 0x8a93a3, x, y, z, s, s * .7, s);
    const rain = range(30, () => mesh(g, box, 0x8fd6ff, 0, 0, 0, .012, .09, .012, .85));
    const bolt = range(3, () => mesh(g, box, 0xfff27a, 0, 0, 0, .03, .1, .03, 1, true));
    const puddle = mesh(g, disc, 0x6fb4dd, 0, .02, 0, .4, .004, .4, .45);
    return ({ t, k, y }) => {
      cloud.scale.setScalar(k); cloud.position.x = sin(t * 1.6) * .08;
      rain.forEach((d, i) => { const q = frac(t * 1.6 + i * .618), a = i * 2.4, rad = .05 + frac(i * .37) * .3; d.visible = t > .8 && k > .7; d.position.set(cloud.position.x + cos(a) * rad, 2.2 - q * 2.15 - y, sin(a) * rad); });
      const zap = t > 3.4 && t < 3.75 && Math.floor(t * 24) % 2 === 0, pts = [[.1, 2.18], [-.06, 2.04], [.08, 1.97], [-.02, 1.83]];
      bolt.forEach((o, i) => { o.visible = zap; segment(o, new THREE.Vector3(pts[i][0], pts[i][1], .05), new THREE.Vector3(pts[i + 1][0], pts[i + 1][1], .05), .025); });
      puddle.position.y = .02 - y; puddle.scale.set(.4 * Math.min(1, t / 3) * k, .004, .4 * Math.min(1, t / 3) * k);
    };
  },
  hologram(g) {
    const map = group(g, 0, 1.12, .66);
    mesh(map, box, 0x35e0ff, 0, 0, 0, .86, .008, .52, .22, true);
    for (let i = 0; i <= 6; i++) mesh(map, box, 0x35e0ff, -.43 + i * .143, .006, 0, .004, .004, .52, .7, true);
    for (let i = 0; i <= 4; i++) mesh(map, box, 0x35e0ff, 0, .006, -.26 + i * .13, .86, .004, .004, .7, true);
    const towers = range(7, i => mesh(map, box, 0x8fe8ff, -.32 + frac(i * .618) * .66, .05, -.18 + frac(i * .37) * .38, .07, .1, .07, .55, true));
    const marks = [0xff4b3f, 0x4aa8ff, 0xffd23f].map(c => mesh(map, cone, c, 0, .2, 0, .035, .08, .035, .95, true));
    const scan = mesh(map, box, 0xffffff, 0, .02, 0, .86, .004, .02, .8, true);
    return ({ t, k }) => {
      map.scale.set(k, 1, k); map.visible = k > .03;
      towers.forEach((o, i) => { const h = (.05 + frac(i * .71) * .14) * THREE.MathUtils.smoothstep(t, .8 + i * .12, 1.6 + i * .12); o.scale.y = Math.max(.001, h); o.position.y = h / 2; });
      marks.forEach((m, i) => { m.rotation.x = Math.PI; m.visible = t > 1.6 + i * .7; m.position.set(-.26 + i * .26 + sin(t + i) * .02, .22 + sin(t * 4 + i) * .02, i === 1 ? .12 : -.08); });
      scan.position.z = -.26 + frac(t * .5) * .52;
    };
  },
};

// Ambiance commune : lumière au sol et poussières en suspension à la couleur de l'effet
const MOOD: Partial<Record<Fx, [number, number]>> = { guitar: [0x35e0ff, 0x9ff0ff], aura: [0x7ef0c0, 0xc8fff0], trophy: [0xffc23a, 0xffe9a0], crown: [0xffc23a, 0xfff1b8], bills: [0x7fdf6a, 0xc8f0b0], hearts: [0xff4f7a, 0xffb0c4], robot: [0x35e0ff, 0x9ff0ff], hologram: [0x35e0ff, 0x8fe8ff], flag: [0xd9b347, 0xffe9a0] };
function mood(g: THREE.Group, [ground, air]: [number, number]): Update {
  const light = pool(g, ground), heart = puff(g, 'glow', ground, 1.9, .2), dust = range(22, () => puff(g, 'spark', air, .08));
  return ({ t, k, y }) => {
    light.position.set(0, .025 - y, 0); light.scale.setScalar((2.5 + sin(t * 3) * .15) * k);
    heart.position.set(0, 1.2, -.4); fade(heart, (.22 + sin(t * 2.6) * .05) * k);
    dust.forEach((o, i) => { const q = frac(t * .3 + i * .618), a = i * 2.4 + t * .5, rad = .4 + frac(i * .37) * .55; o.position.set(cos(a) * rad, q * 2.3 - y, sin(a) * rad); fade(o, Math.sin(q * Math.PI) * k); });
  };
}

export function createEmoteFx(parent: THREE.Object3D) {
  const made = new Map<Fx, { g: THREE.Group; update: Update }>();
  let shown: Fx | undefined;
  return {
    show(fx: Fx | undefined, f: FxFrame) {
      if (shown && shown !== fx) made.get(shown)!.g.visible = false;
      shown = fx; if (!fx) return;
      let e = made.get(fx);
      if (!e) {
        const g = group(parent), own = BUILD[fx](g), tint = MOOD[fx], extra = tint && mood(g, tint);
        made.set(fx, e = { g, update: extra ? v => { own(v); extra(v); } : own });
      }
      e.g.visible = true; e.update(f);
    },
    stop() { if (shown) made.get(shown)!.g.visible = false; shown = undefined; },
  };
}
