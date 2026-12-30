// Effets spéciaux des émotes : objets qui apparaissent, lumières, particules. Purement décoratifs :
// ils n'arrêtent aucune balle, restent autour du soldat et disparaissent avec l'émote.
import * as THREE from 'three';
import type { Fx } from './emotes';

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
// aile : plumes en éventail, repliées puis déployées
function wings(g: THREE.Object3D, inner: number, outer: number) {
  const sides = [-1, 1].map(side => {
    const root = group(g, side * .1, 1.34, -.2);
    const feathers = range(9, i => {
      const f = group(root), len = .5 + sin((i + 1) / 10 * Math.PI) * .55;
      mesh(f, gem, i % 2 ? inner : outer, side * len / 2, 0, -i * .006, len / 2, .075, .012, .85, true);
      mesh(f, gem, inner, side * len * .3, 0, .004, len * .3, .034, .008, .9, true);
      return f;
    });
    return { side, root, feathers };
  });
  return (t: number, open: number) => sides.forEach(w => {
    const flap = sin(t * 4.2) * .12;
    w.root.rotation.y = w.side * (.25 + (1 - open) * 1.2 + flap * .5);
    w.feathers.forEach((f, i) => { f.rotation.z = w.side * (-.75 + i * .2 + flap) * open - w.side * (1 - open) * 1.2; f.position.y = i * .03; f.scale.setScalar(.4 + .75 * open); });
  });
}

const BUILD: Record<Fx, (g: THREE.Group) => Update> = {
  dj(g) {
    const desk = group(g, 0, 0, .56);
    mesh(desk, box, 0x17181f, 0, .93, 0, .98, .1, .42); mesh(desk, box, 0x242733, 0, .45, .14, .92, .86, .04);
    const lamps = range(7, i => mesh(desk, box, [0x35e0ff, 0xff3fb4, 0xffd23f][i % 3], -.36 + i * .12, .66, .17, .07, .5, .02, .85, true));
    const discs = [-.29, .29].map(x => { const d = group(desk, x, .99, 0); mesh(d, disc, 0x08080a, 0, 0, 0, .17, .016, .17); mesh(d, disc, 0xff3fb4, 0, .012, 0, .055, .006, .055); mesh(d, box, 0xe8e8f0, .11, .012, 0, .07, .006, .014); return d; });
    mesh(desk, box, 0x35e0ff, 0, .99, -.08, .1, .012, .03); mesh(desk, box, 0xffd23f, 0, .99, .08, .1, .012, .03);
    const notes = range(11, i => sprite(g, i % 3 ? 'note' : 'notes', ['#35e0ff', '#ff3fb4', '#ffd23f', '#8cff66'][i % 4]));
    return ({ t, k }) => {
      desk.scale.set(1, k, 1);
      discs.forEach((d, i) => d.rotation.y = i ? -t * 5 + sin(t * 14) * .7 : t * 4);
      lamps.forEach((l, i) => { const h = .12 + Math.abs(sin(t * (5 + i % 3) + i)) * .42; l.scale.y = h; l.position.y = .42 + h / 2; });
      rising(notes, t, [0, 1.15, .42], .42, 1.35, .75, .2 * k);
    };
  },
  guitar(g) {
    const axe = group(g);
    mesh(axe, disc, 0x35e0ff, 0, 0, 0, .19, .06, .19, .9, true).rotation.x = Math.PI / 2;
    mesh(axe, disc, 0x35e0ff, .14, .08, 0, .13, .06, .13, .9, true).rotation.x = Math.PI / 2;
    mesh(axe, box, 0xffffff, .42, .2, 0, .52, .05, .035).rotation.z = .42; mesh(axe, box, 0xff3fb4, .7, .32, 0, .14, .1, .04).rotation.z = .42;
    for (const dy of [-.025, .025]) mesh(axe, box, 0xfff2b0, .22, .1 + dy, .045, .8, .006, .006, 1, true).rotation.z = .42;
    const notes = range(9, i => sprite(g, i % 2 ? 'note' : 'notes', i % 3 ? '#35e0ff' : '#ff3fb4'));
    return ({ t, k, r }) => { axe.position.set(r.x + .06, r.y + .02, r.z); axe.scale.setScalar(k); rising(notes, t, [.25, 1.3, .35], .55, 1.1, .55, .18 * k); };
  },
  drums(g) {
    const kit = group(g);
    for (const [x, y, z, rad, c] of [[-.3, .9, .44, .16, 0xb3261e], [.26, .9, .46, .16, 0xb3261e], [0, .42, .62, .32, 0x2b4f8c], [.55, .72, .3, .18, 0x56603c]]) {
      mesh(kit, disc, c, x, y, z, rad, rad < .3 ? .16 : .26, rad).rotation.x = rad > .3 ? Math.PI / 2 : 0;
      if (rad < .3) { mesh(kit, disc, 0xf2ead8, x, y + .085, z, rad * .95, .012, rad * .95); mesh(kit, box, 0x777c84, x, (y - .08) / 2, z, .025, y - .08, .025); }
    }
    const plates = [[-.62, 1.3, .34], [.66, 1.24, .4]].map(([x, y, z]) => { mesh(kit, box, 0x777c84, x, y / 2, z, .022, y, .022); return mesh(kit, disc, 0xe6c14a, x, y, z, .2, .012, .2); });
    const sticks = [0, 1].map(() => mesh(g, box, 0xe0b877, 0, 0, 0, .025, .025, .34));
    const notes = range(8, i => sprite(g, i % 2 ? 'note' : 'notes', i % 2 ? '#ffd23f' : '#ff7a45'));
    return ({ t, k, r, l }) => {
      kit.scale.setScalar(k);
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
    return ({ t, k, y }) => {
      flap(t, k); halo.scale.set(.2 * k, .2 * k, .3); halo.position.y = 2.02 + sin(t * 3) * .02; beam.scale.set(.75 * k, 3.2, .75 * k); beam.position.y = 1.6 - y;
      rising(motes, t, [0, .1 - y, 0], .3, 2.2, .65, .024 * k);
    };
  },
  phoenix(g) {
    const flap = wings(g, 0xffd23f, 0xff4b1f);
    const flames = range(26, i => mesh(g, gem, [0xffd23f, 0xff8a1f, 0xff4b1f][i % 3], 0, 0, 0, .04, .07, .04, .85, true));
    const ringFire = mesh(g, ring, 0xff6a1f, 0, .05, 0, .7, .7, .7, .8, true); ringFire.rotation.x = Math.PI / 2;
    return ({ t, y }) => {
      const open = THREE.MathUtils.smoothstep(t, 1.6, 2.4) * (1 - THREE.MathUtils.smoothstep(t, 5.6, 6.6));
      flap(t * 1.4, open); ringFire.scale.setScalar(.25 + open * .55 + sin(t * 9) * .02); ringFire.position.y = .05 - y;
      rising(flames, t, [0, .05 - y, 0], .7, 1.1 + open * .9, .55, .06 * Math.max(open, Math.min(1, t)));
    };
  },
  fireball(g) {
    const shots = range(9, () => { const s = group(g); mesh(s, ball, 0xfff1a8, 0, 0, 0, .06); mesh(s, ball, 0xff8a1f, 0, 0, -.03, .11, .1, .13, .75, true); const tail = range(4, i => mesh(s, gem, i % 2 ? 0xff4b1f : 0xffb13f, 0, 0, -.14 - i * .09, .07 - i * .012, .07 - i * .012, .11, .7, true)); return { s, tail }; });
    const glow = [0, 1].map(() => mesh(g, ball, 0xff8a1f, 0, 0, 0, .1, .1, .1, .6, true));
    // instants des directs (main droite puis gauche), puis la grosse boule à deux mains
    const at = [.53, .88, 1.23, 1.58, 1.93, 2.28, 2.63, 3.15];
    return ({ t, k, r, l }) => {
      [r, l].forEach((h, i) => { glow[i].position.copy(h); glow[i].scale.setScalar((.075 + sin(t * 29 + i) * .015) * k); });
      shots.forEach(({ s, tail }, i) => {
        const start = at[i], life = start === 3.15 ? .9 : .42, q = (t - start) / life;
        s.visible = start !== undefined && q >= 0 && q < 1; if (!s.visible) return;
        const big = start === 3.15, side = big ? 0 : i % 2 ? .2 : -.2;
        // la boule quitte le poing, ralentit et se dissipe à moins de deux mètres
        s.position.set(side * (1 - q * .4), 1.3, .55 + (1 - (1 - q) ** 2) * (big ? 1.1 : .9));
        s.scale.setScalar((big ? 2.6 : 1.1) * (q < .6 ? .7 + q : 1.3 * (1 - q) / .4));
        tail.forEach((f, n) => f.rotation.z = t * 20 + n);
      });
    };
  },
  shockwave(g) {
    const rings = range(3, i => { const m = mesh(g, ring, [0x8fd6ff, 0xffffff, 0x4aa8ff][i], 0, .06, .4, 1, 1, 1, .85, true); m.rotation.x = Math.PI / 2; return m; });
    const rocks = range(18, i => mesh(g, gem, i % 2 ? 0x8a7a5a : 0x6b5c42, 0, 0, 0, .05));
    const flash = mesh(g, ball, 0xbfe8ff, -.14, .08, .46, .2, .2, .2, .8, true);
    return ({ t, y }) => {
      const s = t - 1.08;
      rings.forEach((m, i) => { const q = (s - i * .18) / .85; m.visible = q > 0 && q < 1; m.position.y = .06 - y + i * .02; if (m.visible) m.scale.set(.15 + q * 2.1, .15 + q * 2.1, (1 - q) * 2); });
      flash.visible = s > 0 && s < .3; flash.position.y = .08 - y; flash.scale.setScalar(.12 + s * 1.2);
      rocks.forEach((o, i) => { const a = i * 2.4, v = 1.1 + frac(i * .37) * 1.3, h = s * (2.2 + frac(i * .71) * 1.6) - s * s * 4.5; o.visible = s > 0 && h > -.02; o.position.set(cos(a) * v * s - .14, h - y + .03, .46 + sin(a) * v * s); o.rotation.set(s * 9 + i, s * 7, 0); });
    };
  },
  storm(g) {
    const bolts = range(4, i => range(6, () => mesh(g, box, i % 2 ? 0xbfe8ff : 0x8fb8ff, 0, 0, 0, .02, .1, .02, 1, true)));
    const arc = range(5, () => mesh(g, box, 0xffffff, 0, 0, 0, .012, .1, .012, 1, true));
    const clouds = range(7, i => mesh(g, ball, i % 2 ? 0x3a4152 : 0x4b5468, cos(i * .9) * .5, 2.75 + sin(i * 2) * .07, sin(i * .9) * .3, .28, .17, .26));
    const ground = mesh(g, ring, 0x8fb8ff, 0, .05, 0, .8, .8, .8, .7, true); ground.rotation.x = Math.PI / 2;
    const rnd = (n: number) => frac(sin(n * 91.7) * 43758.5) - .5;
    const jag = (list: THREE.Mesh[], a: THREE.Vector3, b: THREE.Vector3, seed: number, amp: number, w: number) => {
      let prev = a.clone();
      list.forEach((o, i) => { const p = a.clone().lerp(b, (i + 1) / list.length); if (i < list.length - 1) p.add(new THREE.Vector3(rnd(seed + i) * amp, rnd(seed + i + 7) * amp * .4, rnd(seed + i + 13) * amp)); segment(o, prev, p, w); prev = p; });
    };
    return ({ t, k, r, l }) => {
      clouds.forEach(c => c.scale.set(.28 * k, .17 * k, .26 * k));
      bolts.forEach((bolt, i) => {
        const beat = Math.floor(t * 9 + i * 1.7), on = k > .8 && (beat + i) % 3 === 0, a = beat * 2.4 + i * 1.6;
        bolt.forEach(o => o.visible = on);
        if (on) jag(bolt, new THREE.Vector3(cos(a) * .3, 2.65, sin(a) * .2), i < 2 ? (i ? l : r).clone() : new THREE.Vector3(cos(a) * .85, .05, sin(a) * .85), beat * 13 + i, .3, .02);
      });
      jag(arc, r, l, Math.floor(t * 17), .2, .01); arc.forEach(o => o.visible = k > .9);
      ground.scale.setScalar(.8 * k + sin(t * 30) * .015);
    };
  },
  aura(g) {
    const orbs = range(6, i => mesh(g, ball, [0x7ef0c0, 0x8fd6ff, 0xd7a8ff][i % 3], 0, 0, 0, .06, .06, .06, .95, true));
    const rings = range(2, i => mesh(g, ring, i ? 0x8fd6ff : 0x7ef0c0, 0, .1, 0, .6, .6, .6, .6, true));
    const motes = range(14, () => mesh(g, gem, 0xc8fff0, 0, 0, 0, .015, .015, .015, .8, true));
    return ({ t, k, y }) => {
      orbs.forEach((o, i) => { const a = t * 1.7 + i * TAU / 6; o.position.set(cos(a) * .78, 1.15 + sin(t * 2.2 + i) * .3 - y * .5, sin(a) * .78); o.scale.setScalar(.055 * k); });
      rings.forEach((m, i) => { m.position.y = .12 + i * .12 - y; m.rotation.x = Math.PI / 2; m.scale.setScalar((.55 + i * .18 + sin(t * 2 + i * 3) * .05) * k); });
      rising(motes, t, [0, -y, 0], .28, 1.9, .55, .018 * k);
    };
  },
  fireworks(g) {
    const colors = [0xff4b6e, 0xffd23f, 0x35e0ff, 0x8cff66, 0xd78bff];
    const shots = range(6, i => ({ rocket: mesh(g, gem, 0xfff1b8, 0, 0, 0, .025, .08, .025, 1, true), sparks: range(22, () => mesh(g, gem, colors[i % 5], 0, 0, 0, .03, .03, .03, 1, true)), x: [-.8, .8, -.35, .55, -.9, .9][i], y: 2.7 + (i % 3) * .22, at: .6 + i * .8 + (i > 3 ? -.45 : 0) }));
    return ({ t }) => shots.forEach(s => {
      const up = (t - s.at) / .55, burst = (t - s.at - .55) / .95;
      s.rocket.visible = up >= 0 && up < 1; s.rocket.position.set(s.x * up, 1.9 + (s.y - 1.9) * up, .2);
      s.sparks.forEach((o, i) => { o.visible = burst >= 0 && burst < 1; if (!o.visible) return; const a = i * 2.4, b = 1 - 2 * (i + .5) / 22, rad = Math.sqrt(1 - b * b), d = (1 - (1 - burst) ** 3) * .75; o.position.set(s.x + cos(a) * rad * d, s.y + b * d - burst * burst * .35, .2 + sin(a) * rad * d); o.scale.setScalar(.035 * (1 - burst * burst)); });
    });
  },
  trophy(g) {
    const cup = group(g);
    mesh(cup, disc, 0xe6b32e, 0, .2, 0, .12, .17, .12); mesh(cup, disc, 0xffd866, 0, .29, 0, .135, .025, .135); mesh(cup, cone, 0xc99a22, 0, .09, 0, .09, .08, .09).rotation.x = Math.PI;
    mesh(cup, disc, 0xc99a22, 0, .04, 0, .025, .09, .025); mesh(cup, box, 0x4a3218, 0, -.02, 0, .17, .06, .17);
    for (const x of [-.13, .13]) mesh(cup, ring, 0xe6b32e, x, .2, 0, .055);
    const shine = mesh(cup, gem, 0xffffff, .07, .28, .11, .03, .03, .03, 1, true);
    const bits = confetti(g, 46, [0xff4b6e, 0xffd23f, 0x35e0ff, 0x8cff66, 0xd78bff], .05, .028);
    return ({ t, k, r, l }) => { cup.position.copy(r).add(l).multiplyScalar(.5); cup.scale.setScalar(k); shine.scale.setScalar(.015 + Math.max(0, sin(t * 7)) * .035); falling(bits, t, 2.8 * k, .95, .34); bits.forEach(b => b.visible = t > 1.4 && k > .5); };
  },
  crown(g) {
    const crown = group(g);
    const band = mesh(crown, ring, 0xffd23f, 0, 0, 0, .16, .16, 1.3); band.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; mesh(crown, cone, 0xffd866, cos(a) * .16, .08, sin(a) * .16, .035, .13, .035); mesh(crown, gem, i % 2 ? 0xff4b6e : 0x35e0ff, cos(a) * .168, .015, sin(a) * .168, .022); }
    const beam = mesh(g, cone, 0xffe9a0, 0, 2, 0, .5, 3, .5, .11, true);
    const stars = range(18, () => mesh(g, gem, 0xfff1b8, 0, 0, 0, .02, .05, .02, 1, true));
    return ({ t, k }) => {
      const down = THREE.MathUtils.smoothstep(t, .5, 2.8);
      crown.position.set(0, 3 - down * 1.08, 0); crown.rotation.y = t * (3 - down * 2.6); crown.scale.setScalar(k);
      beam.scale.set(.5 * k, 3, .5 * k);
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
    mesh(mug, disc, 0xf0ebe0, 0, 0, 0, .06, .12, .06); mesh(mug, disc, 0x3a2414, 0, .062, 0, .05, .004, .05); mesh(mug, ring, 0xf0ebe0, -.065, 0, 0, .032); mesh(mug, box, 0x56603c, 0, 0, .061, .05, .05, .002);
    const steam = range(8, () => mesh(g, ball, 0xffffff, 0, 0, 0, .02, .02, .02, .4));
    return ({ t, k, r }) => {
      mug.position.copy(r).add(new THREE.Vector3(0, .04, .03)); mug.scale.setScalar(k); mug.rotation.x = r.y > 1.45 ? -.6 : 0;
      steam.forEach((s, i) => { const q = frac(t * .7 + i / 8); s.position.set(mug.position.x + sin(q * 8 + i) * .03, mug.position.y + .09 + q * .35, mug.position.z); s.scale.setScalar((.012 + q * .03) * (1 - q) * 1.6 * k); });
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
    mesh(pole, box, 0x8a6a42, 0, .3, 0, .04, 2.2, .04); mesh(pole, gem, 0xffd23f, 0, 1.46, 0, .06, .1, .06);
    const cloth = range(8, i => mesh(pole, box, i % 2 ? 0x56603c : 0x66733f, 0, 1.08, 0, .13, .58, .012));
    const star = mesh(pole, gem, 0xffd23f, 0, 1.08, 0, .1, .13, .02);
    return ({ t, k, r }) => {
      pole.position.set(r.x, r.y - .2, r.z + .02); pole.scale.setScalar(k);
      cloth.forEach((c, i) => { const q = (i + .5) / 8; c.position.set(.07 + i * .126, 1.08 - q * q * .12, sin(t * 7 - i * .8) * .13 * q); c.rotation.y = cos(t * 7 - i * .8) * .5 * q; });
      star.position.set(cloth[3].position.x, cloth[3].position.y, cloth[3].position.z + .02);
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

export function createEmoteFx(parent: THREE.Object3D) {
  const made = new Map<Fx, { g: THREE.Group; update: Update }>();
  let shown: Fx | undefined;
  return {
    show(fx: Fx | undefined, f: FxFrame) {
      if (shown && shown !== fx) made.get(shown)!.g.visible = false;
      shown = fx; if (!fx) return;
      let e = made.get(fx);
      if (!e) { const g = group(parent); made.set(fx, e = { g, update: BUILD[fx](g) }); }
      e.g.visible = true; e.update(f);
    },
    stop() { if (shown) made.get(shown)!.g.visible = false; shown = undefined; },
  };
}
