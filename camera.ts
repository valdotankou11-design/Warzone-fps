// Vue à la troisième personne : caméra à l'épaule et corps animé du joueur.
// La caméra « œil » reste la référence du jeu (position, regard, tirs) : seule l'image est prise de plus loin.
import * as THREE from 'three';
import { scene, boxes, shape, G } from './world';
import { buildSoldier } from './soldier';
import { animate, die, newAnim } from './soldieranim';
import type { Outfit } from './catalog';

export type Player = { x: number; y: number; z: number; alive: boolean; crouch: boolean; aiming: boolean; fwd: number; side: number; reload: number; weapon: number; air: boolean; vy: number; push: number; land: number };
// émote en cours : la caméra tourne librement autour du soldat, qui ne bouge pas pour la suivre
export type Show = { id: string; t: number; yaw: number; pitch: number };

export function createThirdPerson() {
  const cam = new THREE.PerspectiveCamera(75, 1, .1, 400); cam.rotation.order = 'YXZ';
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g);
  const body = buildSoldier(0, 0, {}); g.add(body.root);
  const flash = shape(G.rock, 0, 0, 0, 0, .1, .1, .2, body.aim); flash.material = new THREE.MeshBasicMaterial({ color: 0xffd35a }); flash.visible = false;
  let anim = newAnim(), pose = 0, kick = 0, fall = 0, style = 0, side = .8, dist = 2.8, lift = 0;
  const ray = new THREE.Raycaster(), sight = new THREE.Ray(), hit = new THREE.Vector3();
  const rest = () => { body.emote(null); for (const o of [body.up, body.aim, body.armL, body.head, ...body.legs, ...body.knees]) o.rotation.set(0, 0, 0); body.root.position.y = body.up.position.y = body.aim.position.z = 0; anim = newAnim(); pose = fall = kick = 0; };
  // distance libre entre deux points : la caméra ne traverse ni mur ni décor
  function reach(from: THREE.Vector3, to: THREE.Vector3) {
    sight.origin.copy(from); sight.direction.copy(to).sub(from);
    let max = sight.direction.length(); sight.direction.normalize();
    for (const b of boxes) if (sight.intersectBox(b, hit)) max = Math.min(max, hit.distanceTo(from) - .3);
    return Math.max(0, max);
  }
  return {
    cam,
    dress(o: Outfit) { body.dress(o, false); },
    reset: rest,
    hide() { g.visible = false; },
    shoot() { kick = .09; },
    // grenade en main : 0 tenue devant, .45 armée derrière la tête, puis lancer jusqu'à 1 ; < 0 : aucune
    grenade(p: number) { body.throwing(p); },
    // à appeler à chaque image où la vue extérieure est active
    update(dt: number, p: Player, eye: THREE.PerspectiveCamera, show?: Show) {
      const yaw = eye.rotation.y, pitch = eye.rotation.x;
      g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw + Math.PI, 0); body.hold(p.weapon);
      kick = Math.max(0, kick - dt);
      if (p.alive && show) {
        body.emote(show.id, show.t); flash.visible = false;
        const from = new THREE.Vector3(p.x, p.y + 1.2, p.z), rot = new THREE.Euler(show.pitch, yaw + show.yaw, 0, 'YXZ');
        const want = new THREE.Vector3(0, 0, 3.1).applyEuler(rot).add(from); want.y = Math.max(.25, want.y);
        const free = reach(from, want), full = from.distanceTo(want), k = Math.min(1, show.t / .3);
        cam.position.lerpVectors(from, want, (full ? free / full : 0) * (.45 + .55 * k * k * (3 - 2 * k))); cam.rotation.copy(rot);
        g.visible = free > .5;
        if (cam.fov !== 70 || cam.aspect !== eye.aspect) { cam.fov = 70; cam.aspect = eye.aspect; cam.updateProjectionMatrix(); }
        cam.updateMatrixWorld(); g.updateMatrixWorld(true); return;
      }
      body.emote(null);
      if (p.alive) {
        if (fall) { g.rotation.set(0, yaw + Math.PI, 0); rest(); }
        body.aim.rotation.x = pose;
        animate(body, anim, { fwd: p.fwd, side: p.side, crouch: p.crouch, ready: true, reload: p.reload, kick: kick > 0 ? .07 : 0, flinch: 0, scan: false, air: p.air, vy: p.vy, kick2: p.push, landed: p.land }, dt);
        body.thrust(p.push);
        pose = body.aim.rotation.x; body.aim.rotation.x = pose - pitch; // le fusil suit la visée
      } else {
        if (!fall) style = Math.floor(Math.random() * 3);
        fall += dt; body.thrust(0); die(body, g, fall, style, p.y);
      }
      const m = body.muzzle(); flash.position.set(m.x, m.y, m.z); flash.visible = p.alive && kick > .04;
      // placement : derrière l'épaule droite, plus près en visée
      const k = Math.min(1, dt * 12);
      side += ((p.aiming ? 1 : .8) - side) * k; dist += ((p.aiming ? 2.9 : 2.8) - dist) * k;
      lift += ((p.air && !p.aiming ? 1 : 0) - lift) * Math.min(1, dt * 7); // en vol, la caméra recule et descend : les bottes restent visibles
      const from = new THREE.Vector3(p.x, p.alive ? eye.position.y : p.y + 1.4, p.z), rot = new THREE.Euler(pitch, yaw, 0, 'YXZ');
      const want = new THREE.Vector3(side, .32 - .42 * lift, dist + 1.1 * lift).applyEuler(rot).add(from); want.y = Math.max(.25, want.y);
      const free = reach(from, want), full = from.distanceTo(want);
      cam.position.lerpVectors(from, want, full ? free / full : 0); cam.rotation.copy(rot);
      g.visible = free > .7;
      if (cam.fov !== eye.fov || cam.aspect !== eye.aspect) { cam.fov = eye.fov; cam.aspect = eye.aspect; cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld(); g.updateMatrixWorld(true);
    },
    // direction de tir depuis l'œil vers le point placé sous le réticule
    aim(eye: THREE.Vector3, targets: THREE.Object3D[], range: number) {
      const dir = cam.getWorldDirection(new THREE.Vector3());
      ray.set(cam.position, dir); ray.near = Math.max(0, eye.clone().sub(cam.position).dot(dir)); ray.far = ray.near + range;
      const h = ray.intersectObjects(targets, true)[0];
      return (h ? h.point.clone() : cam.position.clone().addScaledVector(dir, ray.far)).sub(eye).normalize();
    },
    muzzle() { const m = body.muzzle(); return body.aim.localToWorld(new THREE.Vector3(m.x, m.y, m.z)); },
  };
}
