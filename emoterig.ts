// Corps du soldat pendant une émote : bras articulés (épaule, coude, main), jambes, buste, tête, objets et effets.
// Purement décoratif : rien ici n'arrête les balles ni ne change les règles du combat.
import * as THREE from 'three';
import { merge, solid, Part, trunk } from './parts';
import { Emote, Pose, V3, poseAt, smooth } from './emotes';
import { createEmoteFx } from './emotefx';

const L1 = .29, L2 = .3, SHOULDER = .31;
const DOWN = new THREE.Vector3(0, -1, 0);
export type Colors = { uniform: number; glove: number };
type Rig = { root: THREE.Group; up: THREE.Group; aim: THREE.Group; head: THREE.Object3D; legs: THREE.Group[]; knees: THREE.Group[] };

const cache = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry]>();
function armGeometry(c: Colors) {
  const key = `${c.uniform}/${c.glove}`; let g = cache.get(key); if (g) return g;
  const upper: Part[] = [trunk(c.uniform, 0, -L1 / 2, 0, .128, L1 + .04, .138), ['ball', c.uniform, 0, 0, 0, .08, .08, .08], ['ball', c.uniform, 0, -L1, 0, .058, .058, .058]];
  // main ouverte : paume, quatre doigts et pouce
  const fore = (thumb: number): Part[] => {
    const out: Part[] = [trunk(c.uniform, 0, -L2 / 2 + .02, 0, .105, L2 - .03, .11), ['box', 0x15170f, 0, -L2 + .06, 0, .09, .045, .092], ['box', c.glove, 0, -L2, 0, .082, .08, .05],
      trunk(c.glove, thumb * .052, -L2 - .005, .022, .028, .062, .03)];
    for (let i = 0; i < 4; i++) out.push(trunk(c.glove, -.03 + i * .02, -L2 - .062, .004, .022, i === 0 || i === 3 ? .056 : .068, .028));
    return out;
  };
  cache.set(key, g = [merge(upper), merge(fore(1)), merge(fore(-1))]); return g;
}

export function createEmoteRig(rig: Rig, mesh: (g: THREE.BufferGeometry, p: THREE.Object3D, m?: THREE.Material) => THREE.Mesh, badge: THREE.Material) {
  const holder = new THREE.Group(); rig.up.add(holder);
  const empty = new THREE.BufferGeometry();
  // côté 0 : bras droit (-x), côté 1 : bras gauche (+x)
  const arms = [-1, 1].map(side => {
    const upper = mesh(empty, holder), fore = mesh(empty, holder);
    const band = mesh(merge([['box', 0xffffff, 0, -.09, 0, .15, .075, .16]]), upper, badge);
    upper.position.set(side * SHOULDER, 1.38, 0);
    return { side, upper, fore, band };
  });
  const basic = (color: number) => new THREE.MeshBasicMaterial({ color });
  const deco = (geo: THREE.BufferGeometry, color: number, parent: THREE.Object3D) => { const o = new THREE.Mesh(geo, basic(color)); o.raycast = () => {}; parent.add(o); return o; };
  const cube = new THREE.BoxGeometry(1, 1, 1), gem = new THREE.OctahedronGeometry(1);
  // plaques d'identité et leur chaînette
  const tags = new THREE.Group(); holder.add(tags);
  for (const [x, y, rz] of [[-.025, -.16, .12], [.035, -.19, -.1]]) { const p = deco(cube, 0xb9c2cc, tags); p.scale.set(.055, .09, .008); p.position.set(x, y, 0); p.rotation.z = rz; const chain = deco(cube, 0x8a9099, tags); chain.scale.set(.006, .14, .006); chain.position.set(x / 2, -.075, 0); chain.rotation.z = x * 4; }
  const shine = deco(gem, 0xffd86b, tags); shine.position.set(0, -.17, .03);
  // torche de signalisation
  const flare = new THREE.Group(); holder.add(flare);
  const stick = deco(cube, 0xb3261e, flare); stick.scale.set(.045, .22, .045); stick.position.y = .08;
  const flame = deco(gem, 0xffb347, flare); flame.position.y = .24;
  // étincelles : quelques éclats, petits pour ne pas masquer la scène
  const sparks = Array.from({ length: 12 }, (_, i) => deco(gem, [0xffd35a, 0xff8a3d, 0x8fd6ff][i % 3], holder));
  holder.visible = false;
  // effets spéciaux attachés au soldat et non à son buste : une table ou des ailes ne suivent pas chaque geste
  const effects = createEmoteFx(rig.root);
  let on = false;
  const v = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
  function solve(arm: typeof arms[number], target: V3, pole: V3) {
    const s = arm.upper.position, d = v(target).sub(s), len = THREE.MathUtils.clamp(d.length(), .12, L1 + L2 - .002); d.normalize();
    const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const n = v(pole); n.addScaledVector(d, -n.dot(d)).normalize();
    const elbow = s.clone().addScaledVector(d, a).addScaledVector(n, h), hand = s.clone().addScaledVector(d, len);
    arm.upper.quaternion.setFromUnitVectors(DOWN, elbow.clone().sub(s).normalize());
    arm.fore.position.copy(elbow); arm.fore.quaternion.setFromUnitVectors(DOWN, hand.clone().sub(elbow).normalize());
    return hand;
  }
  const pivot = (o: THREE.Object3D, y: number) => o.position.set(0, y, 0).sub(new THREE.Vector3(0, y, 0).applyEuler(o.rotation));
  function apply(p: Pose, t: number, e: Emote) {
    rig.root.rotation.y = p.yaw; rig.root.position.y = p.y;
    for (const [i, leg] of [p.legR, p.legL].entries()) { rig.legs[i].rotation.set(leg[0], 0, leg[1]); rig.knees[i].rotation.set(leg[2], 0, 0); }
    rig.up.rotation.set(...p.up); pivot(rig.up, .9);
    rig.head.rotation.set(...p.head); pivot(rig.head, 1.52);
    const hand = solve(arms[0], p.r, p.er), other = solve(arms[1], p.l, p.el);
    const body = (v3: THREE.Vector3) => v3.clone().applyEuler(rig.up.rotation).add(rig.up.position);
    effects.show(e.fx, { t, k: smooth(t / .45) * smooth((e.duration - t) / .45), r: body(hand), l: body(other), y: p.y });
    tags.visible = p.prop === 'tags'; flare.visible = p.prop === 'flare';
    tags.position.copy(hand); flare.position.copy(hand);
    shine.scale.setScalar(.012 + p.glint * (.022 + Math.abs(Math.sin(t * 7)) * .018)); shine.visible = p.glint > .05; shine.rotation.z = t * 3;
    flame.scale.set(.045, .07 + Math.sin(t * 31) * .012, .045); flame.rotation.y = t * 9;
    // gerbe depuis la torche, ou pluie d'éclats au-dessus des bras levés
    sparks.forEach((s, i) => {
      const k = (t * .85 + i * .618) % 1, a = i * 2.4 + t * .7;
      s.visible = p.sparks > .15 + (i % 4) * .15;
      if (p.prop === 'flare') s.position.set(hand.x + Math.cos(a) * k * .45, hand.y + .24 + k * .35 - k * k * .75, hand.z + Math.sin(a) * k * .45);
      else s.position.set(Math.cos(a) * (.35 + (i % 3) * .14), 2.35 - k * .8, Math.sin(a) * (.3 + (i % 3) * .1));
      s.scale.setScalar(.022 * (1 - k * .6)); s.rotation.set(t * 5 + i, t * 4, 0);
    });
  }
  return {
    get on() { return on; },
    show(e: Emote, t: number, colors: Colors, bands: boolean) {
      const g = armGeometry(colors);
      for (const a of arms) { a.upper.geometry = g[0]; a.fore.geometry = g[a.side < 0 ? 1 : 2]; a.band.visible = bands; }
      on = holder.visible = true; rig.aim.visible = false;
      apply(poseAt(e, t), t, e);
    },
    stop() {
      if (!on) return;
      on = holder.visible = false; rig.aim.visible = true; effects.stop();
      rig.root.rotation.y = 0; rig.root.position.y = 0; rig.up.position.set(0, 0, 0); rig.up.rotation.set(0, 0, 0);
      rig.head.position.set(0, 0, 0); rig.head.rotation.set(0, 0, 0);
      for (const l of [...rig.legs, ...rig.knees]) l.rotation.set(0, 0, 0);
    },
  };
}
