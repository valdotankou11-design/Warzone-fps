// Corps du soldat pendant une émote : bras articulés (épaule, coude, main), jambes, buste, tête, objets et effets.
// Purement décoratif : rien ici n'arrête les balles ni ne change les règles du combat.
import * as THREE from 'three';
import { Emote, Pose, V3, poseAt, smooth } from './emotes';
import { createEmoteFx } from './emotefx';
import { LIFT } from './anatomy';
import type { Arms, Reach } from './arms';

type Rig = { root: THREE.Group; up: THREE.Group; aim: THREE.Group; head: THREE.Object3D; legs: THREE.Group[]; knees: THREE.Group[]; arms: Arms };

// gestes propres à chaque émote : forme des mains et, si nécessaire, orientation imposée [doigts, paume]
type Gesture = { pose?: Reach['pose']; r?: (t: number, p: Pose) => [V3, V3] | null; l?: (t: number, p: Pose) => [V3, V3] | null };
const GESTURES: Record<string, Gesture> = {
  salute: { pose: ['open', 'relax'], r: (t, p) => p.r[1] > 1.3 ? [[.92, .36, .1], [.12, -.55, .82]] : null },
  hello: { pose: ['open', 'relax'], r: (t, p) => p.r[1] > 1.3 ? [[Math.sin(t * 9) * .3, 1, 0], [0, 0, 1]] : null },
  copy: { pose: ['relax', 'relax'] }, victory: { pose: ['fist', 'fist'] }, flex: { pose: ['fist', 'fist'] }, fireball: { pose: ['fist', 'fist'] },
  shockwave: { pose: ['fist', 'open'] }, respect: { pose: ['fist', 'relax'] }, sentry: { pose: ['fist', 'fist'] }, jump: { pose: ['fist', 'fist'] },
  regroup: { pose: ['relax', 'relax'] }, comeon: { pose: ['open', 'relax'], r: () => [[0, .15, 1], [0, 1, -.1]] },
  facepalm: { pose: ['open', 'relax'], r: (t, p) => p.r[1] > 1.4 ? [[.25, 1, .05], [0, -.05, -1]] : null },
  laugh: { pose: ['open', 'relax'] }, hearts: { pose: ['support', 'support'], r: () => [[.8, -.25, .1], [0, 0, -1]], l: () => [[-.8, -.25, .1], [0, 0, -1]] },
  trophy: { pose: ['grip', 'grip'] }, flag: { pose: ['fist', 'fist'] }, drums: { pose: ['fist', 'fist'] }, guitar: { pose: ['grip', 'grip'] },
  coffee: { pose: ['grip', 'relax'] }, angel: { pose: ['open', 'open'] }, storm: { pose: ['open', 'open'] }, phoenix: { pose: ['open', 'open'] },
  clap: { pose: ['open', 'open'], r: () => [[.15, .75, .65], [1, 0, 0]], l: () => [[-.15, .75, .65], [-1, 0, 0]] },
};

export function createEmoteRig(rig: Rig, mesh: (g: THREE.BufferGeometry, p: THREE.Object3D, m?: THREE.Material) => THREE.Mesh) {
  const holder = new THREE.Group(); holder.position.y = LIFT; rig.up.add(holder);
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
  const pivot = (o: THREE.Object3D, y: number) => o.position.set(0, y, 0).sub(new THREE.Vector3(0, y, 0).applyEuler(o.rotation));
  function apply(p: Pose, t: number, e: Emote) {
    rig.root.rotation.y = p.yaw; rig.root.position.y = p.y < 0 ? p.y * 1.12 : p.y;
    for (const [i, leg] of [p.legR, p.legL].entries()) { rig.legs[i].rotation.set(leg[0], 0, leg[1]); rig.knees[i].rotation.set(leg[2], 0, 0); }
    rig.up.rotation.set(...p.up); pivot(rig.up, .9 + LIFT);
    rig.head.rotation.set(...p.head); pivot(rig.head, 1.52);
    const g = GESTURES[e.id];
    rig.arms.override({ r: p.r, l: p.l, er: p.er, el: p.el, rHand: g?.r?.(t, p), lHand: g?.l?.(t, p), pose: g?.pose ?? ['relax', 'relax'] });
    rig.arms.solve();
    const [hand, other] = rig.arms.hands();
    const body = (v3: THREE.Vector3) => v3.clone().setY(v3.y + LIFT).applyEuler(rig.up.rotation).add(rig.up.position);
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
    show(e: Emote, t: number) {
      on = holder.visible = true; rig.aim.visible = false;
      apply(poseAt(e, t), t, e);
    },
    stop() {
      if (!on) return;
      on = holder.visible = false; rig.aim.visible = true; effects.stop(); rig.arms.override(null);
      rig.root.rotation.y = 0; rig.root.position.y = 0; rig.up.position.set(0, 0, 0); rig.up.rotation.set(0, 0, 0);
      rig.head.position.set(0, 0, 0); rig.head.rotation.set(0, 0, 0);
      for (const l of [...rig.legs, ...rig.knees]) l.rotation.set(0, 0, 0);
    },
  };
}
