// Arme et bras en vue subjective, avec balancement, recul et rechargement
import * as THREE from 'three';
import { shape, G } from './world';

export function createViewmodel(cam: THREE.Camera) {
  const gun = new THREE.Group(), long = new THREE.Group(); cam.add(gun); gun.add(long); gun.scale.setScalar(.55);
  const p = (g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, parent: THREE.Object3D = gun) => { const m = shape(g, c, x, y, z, w, h, d, parent); m.rotation.x = rx; m.castShadow = false; return m; };
  p(G.box, 0x26282e, 0, 0, 0, .11, .15, .55); p(G.box, 0x15171b, 0, .095, -.02, .07, .04, .5);
  p(G.box, 0x1b1d22, 0, -.14, .17, .07, .18, .1, .35);
  const barrel = p(G.cyl, 0x14161a, 0, .02, -.7, .028, .6, .028, Math.PI / 2);
  p(G.box, 0x9a5a2c, 0, -.02, -.4, .13, .12, .3, 0, long); p(G.box, 0x84481f, 0, -.04, .43, .1, .17, .34, .12, long);
  for (let i = 0; i < 3; i++) p(G.box, 0x23252a, 0, -.14 - i * .09, -.13 - i * i * .025, .075, .11, .12, -.2 - i * .2, long);
  const scope = p(G.cyl, 0x101114, 0, .18, -.05, .06, .34, .06, Math.PI / 2);
  p(G.box, 0x101114, 0, .15, -.6, .025, .09, .03, 0, long);
  // bras : manche camouflée, gant, doigts
  const arm = (x: number, y: number, z: number, rx: number, ry: number) => { const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.set(rx, ry, 0); gun.add(a);
    p(G.box, 0xc99a72, 0, 0, 0, .1, .1, .14, 0, a); p(G.box, 0x2d3326, 0, 0, .1, .14, .13, .12, 0, a); p(G.box, 0x5c6640, 0, 0, .42, .17, .16, .55, 0, a);
    for (const [dx, dz] of [[.04, .3], [-.05, .48], [.03, .6]]) p(G.box, 0x8a8560, dx, .082, dz, .08, .01, .1, 0, a); };
  arm(-.07, -.11, -.33, -.25, -.55); arm(.06, -.14, .2, -.3, .25);
  const flash = p(G.rock, 0xffd35a, 0, .02, -1, .09, .09, .2);
  flash.material = new THREE.MeshBasicMaterial({ color: 0xffd35a });
  const light = new THREE.PointLight(0xffb347, 0, 8); gun.add(light);
  let kick = 0, bob = 0, sx = 0, sy = 0, jolt = 0;
  return {
    shoot() { kick = 1; },
    hit() { jolt = 1; },
    reset() { kick = bob = sx = sy = jolt = 0; },
    sway(dx: number, dy: number) { sx = THREE.MathUtils.clamp(sx - dx * .0003, -.05, .05); sy = THREE.MathUtils.clamp(sy + dy * .0003, -.05, .05); },
    update(dt: number, w: number, len: number, aiming: boolean, speed: number, reloading: boolean, swap: number, sprint: boolean) {
      kick = Math.max(0, kick - dt * 9); jolt = Math.max(0, jolt - dt * 6); bob += dt * speed * 1.7; sx *= 1 - dt * 8; sy *= 1 - dt * 8;
      long.visible = w !== 1; scope.visible = w === 2; barrel.scale.y = len * .75; barrel.position.z = -.28 - len * .375;
      flash.position.z = light.position.z = -.36 - len * .75; flash.visible = kick > .6; flash.rotation.z = Math.random() * 6; light.intensity = flash.visible ? 6 : 0;
      const k = aiming ? .2 : 1;
      gun.position.set((aiming ? 0 : .2) + (sx + Math.sin(bob) * speed * .003) * k, (aiming ? -.1 : -.19) + (sy + Math.abs(Math.cos(bob)) * speed * .0025) * k - (reloading ? .12 : 0) - swap * .25 - jolt * .025, -.42 + kick * .05 + jolt * .03);
      gun.rotation.set(kick * .07 + (reloading ? -.5 : 0) - swap * .6, sprint ? .55 : aiming ? 0 : .04, (reloading ? .5 : sprint ? .15 : 0) + jolt * .09);
    },
  };
}
