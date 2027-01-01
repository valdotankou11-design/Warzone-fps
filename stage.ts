import { lit } from './matter';
// Atelier 3D : le soldat en tenue, animé, que l'on tourne et que l'on approche. Sert aussi aux vignettes.
import * as THREE from 'three';
import { buildSoldier } from './soldier';
import { box, shape, G } from './world';
import { startWeapon } from './loadout';
import { Outfit, Slot, DEFAULT_OUTFIT } from './catalog';
import { getEmote } from './emotes';

export type Focus = 'full' | 'head' | 'torso' | 'legs' | 'feet' | 'arms';
// hauteur visée et hauteur cadrée (mètres)
const VIEWS: Record<Focus, [number, number]> = { full: [1.02, 2.35], head: [1.8, .62], torso: [1.32, 1.3], arms: [1.3, 1.25], legs: [.58, 1.3], feet: [.2, .7] };
export const FOCUS_OF: Record<Slot, Focus> = { body: 'head', uniform: 'torso', pants: 'legs', vest: 'torso', helmet: 'head', face: 'head', eyes: 'head', comms: 'head', gloves: 'arms', arms: 'arms', knees: 'legs', boots: 'feet', back: 'torso', belt: 'torso' };

export function createStage() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x10150f); scene.fog = new THREE.Fog(0x10150f, 6, 16);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3a3325, 1.7)); lit(scene, .6);
  const light = (c: number, i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  light(0xfff0d6, 2.3, 2.5, 3.5, 3); light(0x8fb4ff, 1.3, -3, 2.5, -2); light(0xfff0d6, .9, 2.2, 2, -2.5); light(0xffd9a0, .7, -2, 1, 3); light(0xffffff, .8, .3, 1.6, 4);

  // décor : dalle, mur de hangar, caisses et filet de camouflage
  const set = new THREE.Group(); scene.add(set);
  const b = (x: number, z: number, w: number, h: number, d: number, c: number, y = 0) => box(x, z, w, h, d, c, y, false, set);
  b(0, -1, 14, .1, 10, 0x2c2f27, -.1);
  shape(G.cyl, 0x3d4132, 0, .005, 0, .85, .01, .85, set); shape(G.cyl, 0x262a20, 0, .011, 0, .7, .004, .7, set);
  b(0, -4.2, 14, 4.2, .2, 0x232a1f);
  for (let x = -6; x <= 6; x += 1.5) b(x, -4.05, .12, 4.2, .12, 0x1a2017);
  for (const y of [1.1, 2.6]) b(0, -4.04, 14, .09, .08, 0x1a2017, y);
  for (const [x, z, y, s] of [[-2.9, -2.6, 0, .8], [-2.2, -2.9, 0, .7], [-2.7, -2.65, .8, .55], [3.1, -2.8, 0, .9], [3.0, -2.75, .9, .5]] as const) { b(x, z, s, s, s, 0x4d5635, y); b(x, z, s + .02, .06, s + .02, 0x2b301f, y + s * .5); }
  for (let i = 0; i < 70; i++) { const m = shape(G.box, [0x3d4a2a, 0x525a34, 0x6b6440][i % 3], -2.4 + (i * .618 % 1) * 4.8, 2.5 + (i * .383 % 1) * .9, -3.95, .28, .16, .03, set); m.rotation.z = i; }

  const soldier = buildSoldier(0, 0, {});
  const figure = new THREE.Group(); figure.add(soldier.root); scene.add(figure);
  soldier.legs[0].rotation.z = -.04; soldier.legs[1].rotation.z = .04;

  const cam = new THREE.PerspectiveCamera(30, 1, .1, 40);
  let focus: Focus = 'full', zoom = 1, yaw = .35, aimY = VIEWS.full[0], height = VIEWS.full[1], current: Outfit = DEFAULT_OUTFIT;
  // copie : la tenue d'essai est modifiée sur place, le soldat doit voir un nouvel objet
  const dress = (o: Outfit) => { current = o; soldier.dress({ ...o }, false); };
  const distance = (h: number) => h / 2 / Math.tan(cam.fov * Math.PI / 360);
  let lowered = .52, show: string | null = null, since = -1;
  const pose = (t: number) => {
    const e = getEmote(show);
    if (e) { // l'émote choisie, rejouée en boucle avec une courte pause
      if (since < 0) since = t;
      soldier.root.position.x = 0; soldier.emote(e.id, (t - since) % (e.duration + .7)); return;
    }
    soldier.emote(null); soldier.legs[0].rotation.z = -.055; soldier.legs[1].rotation.z = .055;
    // respiration, transfert de poids, regard
    const breath = Math.sin(t * 1.7);
    soldier.up.position.y = breath * .006; soldier.up.rotation.y = Math.sin(t * .37) * .05; soldier.up.rotation.z = Math.sin(t * .23) * .012;
    soldier.head.rotation.y = Math.sin(t * .31) * .28 * Math.max(0, Math.sin(t * .17));
    // arme abaissée davantage quand on examine le buste, pour ne pas masquer l'équipement
    lowered += ((focus === 'torso' ? 1.02 : .52) - lowered) * .12;
    soldier.aim.rotation.x = lowered + breath * .012; soldier.root.position.x = Math.sin(t * .23) * .012;
  };
  return {
    scene, cam, dress,
    emote(id: string | null) { if (id !== show) { show = id; since = -1; } },
    get focus() { return focus; },
    view(f: Focus, turn?: number) { if (f !== focus) zoom = 1; focus = f; if (turn !== undefined) yaw = turn; },
    face(turn: number) { yaw = turn; },
    rotate(d: number) { yaw += d; },
    zoom(factor: number) { zoom = THREE.MathUtils.clamp(zoom * factor, .55, 1.6); },
    // free : largeur en pixels de la zone non couverte par le panneau (le soldat y est centré)
    update(dt: number, t: number, w: number, h: number, free: number) {
      soldier.hold(startWeapon());
      const k = Math.min(1, dt * 7);
      aimY += (VIEWS[focus][0] - aimY) * k; height += (VIEWS[focus][1] - height) * k;
      figure.rotation.y += Math.atan2(Math.sin(yaw - figure.rotation.y), Math.cos(yaw - figure.rotation.y)) * Math.min(1, dt * 12);
      pose(t);
      cam.aspect = w / h;
      const d = distance(height) * zoom * Math.max(1, .62 * h / Math.max(1, free));
      cam.position.set(0, aimY + d * .07, d); cam.lookAt(0, aimY, 0);
      cam.setViewOffset(w, h, (w - free) / 2, 0, w, h);
    },
    // illustration d'une émote : le soldat, au moment le plus parlant du mouvement
    emoteThumb(renderer: THREE.WebGLRenderer, o: Outfit, id: string) {
      const keep = current, turn = figure.rotation.y, c = renderer.domElement, e = getEmote(id)!;
      dress(o); soldier.root.position.x = 0; soldier.emote(e.id, e.key); figure.rotation.y = e.id === 'spin' ? 0 : .5;
      cam.clearViewOffset(); cam.aspect = c.width / c.height; cam.updateProjectionMatrix();
      // cadrage : en pied pour les mouvements de jambes, plus serré pour les gestes du haut du corps ; fond clair pour détacher la silhouette
      const [y, h] = e.frame ?? ({ jump: [1.45, 2.3], respect: [.85, 1.75], sentry: [1.05, 2.1], spin: [1.05, 2.1], flare: [1.4, 2], victory: [1.45, 1.7], regroup: [1.45, 1.6] } as Record<string, [number, number]>)[id] ?? [1.36, 1.35];
      const side = Math.min(c.width, c.height), d = distance(h * c.height / side), back = scene.background, fog = scene.fog;
      scene.background = new THREE.Color(0x8d8a62); scene.fog = null; set.visible = false;
      const dome = scene.getObjectByName('sky'); if (dome) dome.visible = false;
      cam.position.set(0, y + d * .08, d); cam.lookAt(0, y, 0); renderer.render(scene, cam);
      scene.background = back; scene.fog = fog; set.visible = true; if (dome) dome.visible = true;
      const out = document.createElement('canvas'); out.width = out.height = 160;
      out.getContext('2d')!.drawImage(c, (c.width - side) / 2, (c.height - side) / 2, side, side, 0, 0, 160, 160);
      soldier.emote(null); figure.rotation.y = turn; dress(keep);
      return out.toDataURL('image/jpeg', .85);
    },
    // vignette carrée d'une tenue, cadrée sur l'emplacement voulu
    thumbnail(renderer: THREE.WebGLRenderer, o: Outfit, slot: Slot) {
      const keep = current, turn = figure.rotation.y, c = renderer.domElement;
      dress(o); pose(0); soldier.aim.visible = slot === 'gloves' || slot === 'arms' || slot === 'uniform';
      const [y, hh] = VIEWS[FOCUS_OF[slot]];
      figure.rotation.y = slot === 'back' ? Math.PI - .55 : slot === 'arms' ? .9 : .55;
      cam.clearViewOffset(); cam.aspect = c.width / c.height; cam.updateProjectionMatrix();
      const side = Math.min(c.width, c.height), d = distance(hh * .92 * c.height / side);
      cam.position.set(0, y + d * .08, d); cam.lookAt(0, y, 0); renderer.render(scene, cam);
      const out = document.createElement('canvas'); out.width = out.height = 160;
      out.getContext('2d')!.drawImage(c, (c.width - side) / 2, (c.height - side) / 2, side, side, 0, 0, 160, 160);
      soldier.aim.visible = true; figure.rotation.y = turn; dress(keep);
      return out.toDataURL('image/jpeg', .85);
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
