// Vue subjective : arme tenue à deux mains, visée, tir, rechargement, changement d'arme. Présentation seule.
import * as THREE from 'three';
import { buildGun, V3 } from './gunmodels';
import { weapons } from './config';
import { merge, limb, solid, Part } from './parts';
import { paint, shade } from './outfit';
import { Outfit } from './catalog';
import { grenadeModel } from './grenadefx';

const PAD = 0x1d201c, BARE = 0xa8754f;
type Look = { hand: number; finger: number; sleeve: number; watch: boolean };
// motif resserré : les bras sont vus de tout près
const fine = (c: number) => c >= 0x1000000 ? c + 10 * 0x1000000 : c;
// mêmes gants et même uniforme qu'en vue extérieure
function look(o: Outfit): Look {
  const g = o.gloves.id.split('.')[1], hand = g === 'none' ? BARE : fine(paint(o.gloves.finish));
  return { hand, finger: g === 'none' || g === 'fingerless' ? BARE : hand, sleeve: fine(paint(o.uniform.finish)), watch: o.arms.id === 'arms.watch' };
}
// bras ganté : la main est à l'origine, l'avant-bras part vers le coude
function armParts(side: 1 | -1, support: boolean, l: Look) {
  const elbow = support ? [-.17, -.19, .25] : [.13, -.19, .25], wrist = [side * .022, -.022, .052];
  const parts: Part[] = [
    ['ball', l.hand, side * .024, -.008, .022, .024, .048, .046],
    limb(shade(l.sleeve, .5), wrist, [wrist[0] + elbow[0] * .2, wrist[1] + elbow[1] * .2, wrist[2] + elbow[2] * .2], .062, .068),
    limb(l.sleeve, [wrist[0] + elbow[0] * .18, wrist[1] + elbow[1] * .18, wrist[2] + elbow[2] * .18], elbow, .085, .092),
    limb(shade(l.sleeve), elbow, [elbow[0] * 1.7, elbow[1] * 1.9, elbow[2] * 1.6], .105, .11),
    ['box', PAD, side * .046, .006, .018, .008, .045, .05],
  ];
  // doigts repliés autour de la prise
  for (let i = 0; i < 4; i++) { const y = .027 - i * .022, r = .0205 - (i === 3 ? .003 : 0);
    parts.push(limb(l.finger, [side * .032, y, .012], [side * .03, y, -.026], r), limb(l.finger, [side * .03, y, -.026], [side * .002, y, -.042], r * .92), limb(l.finger, [side * .002, y, -.042], [-side * .024, y, -.03], r * .84), ['ball', PAD, side * .034, y, -.022, .009, .009, .009]); }
  parts.push(limb(l.finger, [-side * .012, .004, .046], [-side * .028, .024, .012], .028), limb(l.finger, [-side * .028, .024, .012], [-side * .02, .046, -.028], .023));
  // couture du gant et sangle du poignet
  parts.push(['box', PAD, wrist[0] + elbow[0] * .06, wrist[1] + elbow[1] * .06, wrist[2] + elbow[2] * .06, .07, .072, .02, .6, side * -.3]);
  if (l.watch && support) parts.push(['box', 0x15170f, wrist[0] + elbow[0] * .1, wrist[1] + elbow[1] * .1 + .036, wrist[2] + elbow[2] * .1, .05, .014, .04]);
  return merge(parts);
}
function arm(side: 1 | -1, support: boolean) {
  const g = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), solid); g.add(mesh);
  return Object.assign(g, { paint(l: Look) { mesh.geometry.dispose(); mesh.geometry = armParts(side, support, l); } });
}

// pose par arme : hanche, visée (distance), recul
const POSE = [
  { hip: [.16, -.18, -.56], ads: -.6, back: .05, lift: .06 },
  { hip: [.13, -.155, -.48], ads: -.6, back: .045, lift: .2 },
  { hip: [.16, -.19, -.56], ads: -.56, back: .08, lift: .1 },
  { hip: [.16, -.18, -.56], ads: -.6, back: .1, lift: .17 },
];
const ease = (t: number) => t * t * (3 - 2 * t);
// 0 → 1 entre a et b
const span = (p: number, a: number, b: number) => ease(Math.max(0, Math.min(1, (p - a) / (b - a))));
const S = .78;

export type ViewState = { weapon: number; aiming: boolean; speed: number; sprint: boolean; reload: number; need: number; swap: number; heal: number; nade?: NadeView };
// grenade en main : goupille tirée ?, force en préparation, lancer en cours (0 → 1)
export type NadeView = { since: number; armed: boolean; power: number; swing: number };

export function createViewmodel(cam: THREE.Camera) {
  const root = new THREE.Group(); cam.add(root);
  const guns = weapons.map((_, n) => n).map(i => { const g = buildGun(i); g.group.scale.setScalar(S); g.group.visible = false; root.add(g.group); return g; });
  const right = arm(1, false), left = arm(-1, true);
  // éclair de bouche : étoile additive
  const fire = new THREE.MeshBasicMaterial({ color: 0xffc45a, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  const flash = new THREE.Mesh(merge([['cone', 0xffffff, 0, 0, -.055, .032, .13, .032, -Math.PI / 2], ['box', 0xffffff, 0, 0, -.01, .15, .012, .012, 0, 0, .6], ['box', 0xffffff, 0, 0, -.01, .15, .012, .012, 0, 0, -.6], ['ball', 0xffffff, 0, 0, 0, .026, .026, .026]]), fire);
  const light = new THREE.PointLight(0xffb347, 0, 8); root.add(flash, light); flash.visible = false;
  // douilles éjectées et cartouche manipulée
  const shellGeo = merge([['cyl', 0xc9a244, 0, 0, 0, .006, .024, .006, 0, 0, Math.PI / 2]]), redGeo = merge([['cyl', 0xa3352b, 0, 0, 0, .012, .045, .012, Math.PI / 2], ['cyl', 0xc9a244, 0, 0, .026, .0125, .012, .0125, Math.PI / 2]]);
  const shells = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(shellGeo, solid); m.visible = false; root.add(m); return { m, v: new THREE.Vector3(), t: 0 }; });
  const loose = new THREE.Mesh(redGeo, solid); loose.visible = false; root.add(loose);
  const bandage = new THREE.Mesh(merge([['box', 0xe8e8e0, 0, 0, 0, .13, .07, .09], ['box', 0xc92f2f, 0, .037, 0, .075, .004, .022], ['box', 0xc92f2f, 0, .038, 0, .022, .004, .065]]), solid); bandage.visible = false; bandage.scale.setScalar(.72); root.add(bandage);
  const nade = grenadeModel(); nade.scale.setScalar(.95); nade.visible = false; root.add(nade);
  let kick = 0, bob = 0, sx = 0, sy = 0, jolt = 0, aim = 0, run = 0, clock = 0, since = 9, shown = 0, last = 0, nextShell = 0, pending = false;
  const at = (v: V3, i: number) => new THREE.Vector3(v[0], v[1], v[2]).multiplyScalar(S).add(guns[i].group.position);
  return {
    root,
    dress(o: Outfit) { const l = look(o); right.paint(l); left.paint(l); },
    shoot() { kick = 1; since = 0; pending = true; },
    hit() { jolt = 1; },
    reset() { kick = bob = sx = sy = jolt = aim = run = 0; since = 9; pending = false; for (const s of shells) s.m.visible = false; },
    sway(dx: number, dy: number) { sx = THREE.MathUtils.clamp(sx - dx * .0002, -.03, .03); sy = THREE.MathUtils.clamp(sy + dy * .0002, -.03, .03); },
    update(dt: number, v: ViewState) {
      clock += dt; since += dt; kick = Math.max(0, kick - dt * (weapons[v.weapon].auto ? 9 : 6)); jolt = Math.max(0, jolt - dt * 6);
      sx *= 1 - Math.min(1, dt * 8); sy *= 1 - Math.min(1, dt * 8); bob += dt * v.speed * 1.7;
      aim += ((v.aiming && v.reload < 0 && !v.swap ? 1 : 0) - aim) * Math.min(1, dt * 14);
      run += ((v.sprint ? 1 : 0) - run) * Math.min(1, dt * 9);
      // changement d'arme : l'ancienne descend, puis la nouvelle monte
      if (v.weapon !== last) { shown = v.swap > .5 ? last : v.weapon; last = v.weapon; pending = false; since = 9; }
      if (v.swap <= .5) shown = v.weapon;
      const down = v.swap ? 1 - Math.abs(2 * v.swap - 1) : 0;
      // k : famille d'animation ; bolt : culasse ou pompe manœuvrée après chaque tir
      const i = shown, k = weapons[i].like, pose = POSE[k], gun = guns[i], spec = gun.spec, bolt = i === 2 || i === 3;
      guns.forEach((g, n) => g.group.visible = n === i);

      const moving = Math.min(1, Math.max(0, v.speed - .5) / 4.5), steady = 1 - aim * .85;
      const breathe = Math.sin(clock * 1.7) * .0035 * (1 - moving);
      const bx = Math.sin(bob) * .011 * moving * (1 + run), by = (Math.abs(Math.cos(bob)) - .6) * .012 * moving * (1 + run);
      const p = v.reload, reloading = p >= 0 ? span(p, 0, .15) * (1 - span(p, .85, 1)) : 0;
      const a = ease(aim), lerp = (h: number, s: number) => h + (s - h) * a;
      gun.group.position.set(
        lerp(pose.hip[0], 0) + (sx + bx) * steady - run * .05 - reloading * .02,
        lerp(pose.hip[1], -spec.sightY * S) + (sy + by + breathe) * steady - down * .28 - jolt * .02 - run * .02 + reloading * .02,
        lerp(pose.hip[2], pose.ads) + kick * kick * pose.back * (1 - a * .4) + jolt * .025);
      gun.group.rotation.set(
        kick * pose.lift * (1 - a * .8) - down * .9 + reloading * (k === 1 ? .35 : .18) + breathe * steady - run * .12,
        run * .75 + (1 - a) * .05 + sx * 1.5 * steady + reloading * .18,
        reloading * (k === 3 ? -.45 : .42) + run * .22 + jolt * .08 - sx * 1.2 * steady);

      // pièces mobiles
      let slide = 0, lift = 0, hand = 0; const magOff = new THREE.Vector3(); let magIn = gun.spec.mag.length > 0;
      if (k === 0 || i === 6) slide = kick * .05;
      if (k === 1) slide = Math.max(kick * .045, p >= 0 ? .045 * (1 - span(p, .78, .84)) : 0);
      // pompe et culasse manœuvrées après le tir
      const cycle = !bolt ? 0 : i === 3 ? span(since, .22, .36) - span(since, .44, .6) : span(since, .3, .5) - span(since, .68, .88);
      if (k === 3) slide = bolt ? cycle * .09 : kick * .03;
      if (i === 2) { slide = cycle * .07; lift = cycle; }
      loose.visible = false; let toLoose = 0;
      if (p >= 0) {
        if (k === 3) { // une insertion par cartouche manquante
          const n = Math.max(1, v.need), q = span(p, .12, .82) * n, k = q - Math.floor(q);
          if (p > .12 && p < .82) { toLoose = 1 - span(k, .3, .75); loose.visible = k < .75; }
          slide = (span(p, .84, .9) - span(p, .92, .98)) * .09;
        } else {
          const out = span(p, .16, .34), back = span(p, .48, .68);
          magOff.set(-.02 * (out - back), -(out - back) * .26, (out - back) * .03);
          magIn = !(p > .34 && p < .48);
          hand = span(p, .06, .18) - span(p, .68, .8);
          if (k === 0) slide = (span(p, .76, .83) - span(p, .84, .9)) * .09;
          if (i === 2) { slide = (span(p, .74, .82) - span(p, .86, .94)) * .07; lift = span(p, .7, .76) - span(p, .92, .98); }
        }
      }
      gun.mag.visible = magIn; gun.mag.position.copy(magOff);
      gun.action.position.set(0, i === 2 ? lift * .02 : 0, slide);
      gun.action.rotation.z = 0;

      // mains : droite sur la poignée, gauche sur le garde-main (ou le chargeur)
      const boltHand = i === 2 ? Math.max(cycle, p >= 0 ? span(p, .68, .74) - span(p, .94, 1) : 0) : 0;
      const grip = at([0, -.045, .055], i);
      right.position.copy(grip).lerp(at([.075, .045, .08 + slide], i), boltHand); right.rotation.copy(gun.group.rotation);
      const support = at([spec.support[0], spec.support[1], spec.support[2] + (k === 3 ? slide : 0)], i);
      if (hand) support.lerp(at(spec.magAt, i).add(magOff), hand);
      if (k === 0 && p >= 0) support.lerp(at([.05, .045, -.02 + slide], i), span(p, .72, .77) - span(p, .88, .95));
      if (k === 3 && toLoose) { support.lerp(at([0, -.06, .03], i), 1 - toLoose * .6); }
      if (loose.visible) { loose.position.copy(at([0, -.05 - toLoose * .14, -.05 + toLoose * .06], i)); loose.rotation.copy(gun.group.rotation); support.lerp(loose.position, .7); }
      left.position.copy(support); left.rotation.copy(gun.group.rotation);
      right.visible = left.visible = true;

      // soin : l'arme sort du champ, les mains ouvrent la trousse et posent le bandage
      const h = v.heal; bandage.visible = h >= 0;
      if (h >= 0) {
        const up = span(h, 0, .12) * (1 - span(h, .9, 1)), wrap = Math.sin(h * Math.PI * 10) * .045 * span(h, .25, .35) * (1 - span(h, .8, .9));
        gun.group.visible = false; loose.visible = false;
        bandage.position.set(.0 + wrap * .4, -.42 + up * .25, -.46);
        bandage.rotation.set(.5, wrap * 4, 0);
        right.position.set(.09, bandage.position.y - .025, bandage.position.z + .02); left.position.set(-.09 + wrap, bandage.position.y - .02 + Math.abs(wrap) * .5, bandage.position.z + .02);
        right.rotation.set(.15, .25, 0); left.rotation.set(.15, -.25, wrap * 3);
      }

      // grenade : l'arme disparaît, la main droite la tient, la gauche tire la goupille
      const n = v.nade; nade.visible = !!n && n.swing < .45;
      if (n) {
        gun.group.visible = false; loose.visible = false; bandage.visible = false;
        const up = span(n.since, 0, n.armed ? .01 : .22), pull = n.armed ? span(n.since, 0, .14) : 0, away = n.armed ? span(n.since, .14, .42) : 0;
        const wind = ease(n.power), fling = n.swing ? span(n.swing, 0, .45) : 0, after = span(n.swing, .45, 1);
        const rx = .17 + wind * .08 - fling * .17 + after * .03, ry = -.33 + up * .15 + wind * .1 - fling * .02 - after * .34, rz = -.48 + wind * .07 - fling * .3 + after * .14;
        nade.position.set(rx + sx + bx, ry + sy + by + breathe, rz); nade.rotation.set(-wind * .4 - fling * .5, -.5, .15);
        right.position.set(nade.position.x + .012, nade.position.y - .012, nade.position.z + .006); right.rotation.set(.1 - wind * .18 + fling * .3 + after * .2, .15 + wind * .15, -.1 - wind * .2);
        left.visible = !n.swing && away < 1;
        // la gauche vient saisir l'anneau puis s'écarte d'un coup sec
        const reach = n.armed ? 1 : span(n.since, .12, .35);
        left.position.set(rx - .045 - (1 - reach) * .2 - pull * .06 - away * .2, ry + .072 - (1 - reach) * .12 - away * .2, rz + .02 + away * .08);
        left.rotation.set(.1, -.4, .5);
        nade.pin.visible = !n.armed || away < 1; nade.pin.position.set(-pull * .07 - away * .2, -away * .2, away * .08);
      }

      // douilles : à chaque tir, ou à la manœuvre de la culasse
      const delay = i === 3 ? .34 : i === 2 ? .48 : 0;
      if (pending && since >= delay) {
        pending = false; const s = shells[nextShell++ % shells.length];
        s.m.geometry = k === 3 ? redGeo : shellGeo; s.m.position.copy(at(spec.eject, i)); s.v.set(.55 + Math.random() * .25, .5 + Math.random() * .2, .1); s.t = .45; s.m.visible = true;
      }
      for (const s of shells) {
        if (!s.m.visible) continue;
        s.v.y -= 3.6 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 14; s.m.rotation.y += dt * 9;
        if ((s.t -= dt) <= 0) s.m.visible = false;
      }
      const muzzle = at(spec.muzzle, i);
      flash.position.copy(muzzle); light.position.copy(muzzle);
      flash.visible = since < .06 && !v.swap && !v.nade; flash.rotation.z = Math.random() * 6; flash.scale.setScalar((k === 1 ? .6 : k === 3 ? 1.25 : .9) * (.8 + Math.random() * .4) * (1 - a * .5));
      light.intensity = flash.visible ? 3 : 0;
    },
    mount() { root.add(right, left); return this; },
  }.mount();
}
