import * as THREE from 'three';
import { scene, shape, G, boxes, solids } from './world';
const ray = new THREE.Raycaster();
const covers = [[-6, -10], [0, -14], [10, 10], [-14, 2], [14, -4], [-3, 8]].map(([x, z]) => new THREE.Vector3(x, 0, z));
const rnd = () => new THREE.Vector3((Math.random() - .5) * 60, 0, -5 - Math.random() * 30);
export const free = (x: number, z: number, y = 0, r = .4) => !boxes.some(b => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r && b.max.y > y + .35 && b.min.y < y + 1.6);
export class Enemy {
  g = new THREE.Group(); legs: THREE.Mesh[] = []; hp = 100; ammo = 20; reload = 0; cool = 1; alert = 0; dead = 0; t = 0;
  goal = rnd(); state: 'patrol' | 'chase' | 'shoot' | 'cover' = 'patrol';
  constructor() {
    const p = (g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = shape(g, c, x, y, z, w, h, d, this.g); m.userData.enemy = this; return m; };
    for (const x of [-.17, .17]) { const leg = p(G.box, 0x3d4430, x, .42, 0, .24, .78, .27); this.legs.push(leg); shape(G.box, 0x17130f, 0, -.47, .1, 1.1, .16, 1.4, leg).userData.enemy = this; }
    p(G.box, 0x59633f, 0, 1.12, 0, .62, .68, .34); p(G.box, 0x2b2f22, 0, 1.15, .2, .5, .46, .12); p(G.box, 0x46492f, 0, 1.15, -.27, .44, .5, .22); p(G.box, 0x1e2118, 0, .82, 0, .66, .12, .38);
    for (const x of [-.14, 0, .14]) p(G.box, 0x6b6a48, x, 1.02, .29, .11, .17, .08);
    p(G.ball, 0xa8754f, 0, 1.64, 0, .18, .2, .18); p(G.ball, 0x39422a, 0, 1.75, -.02, .25, .17, .26); p(G.box, 0x15181a, 0, 1.66, .17, .26, .07, .05);
    for (const x of [-.4, .4]) { p(G.box, 0x59633f, x, 1.2, .1, .16, .46, .18).rotation.x = -.7; p(G.box, 0x2d3326, x * .55, 1.08, .38, .13, .13, .36).rotation.y = -x; }
    p(G.box, 0x111216, .08, 1.14, .55, .1, .14, .85); p(G.box, 0x7a4a25, .08, 1.12, .32, .11, .12, .26);
    shape(G.cyl, 0x4a402c, 0, .02, 0, .45, .02, .45, this.g);
    const tag = shape(G.cone, 0, 0, 2.3, 0, .14, .24, .14, this.g); tag.rotation.x = Math.PI; tag.material = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
    scene.add(this.g); this.spawn();
  }
  spawn() { do this.g.position.copy(rnd()); while (!free(this.g.position.x, this.g.position.z)); this.g.rotation.set(0, 0, 0); this.hp = 100; this.dead = 0; this.state = 'patrol'; this.alert = 0; }
  hit(d: number) { if (this.dead) return false; this.hp -= d; this.alert = 6; if (this.hp > 0) return false; this.dead = 5; return true; }
  update(dt: number, eye: THREE.Vector3, all: Enemy[], shoot: (d: number) => void) {
    if (this.dead) { this.g.rotation.x = Math.max(-1.5, this.g.rotation.x - dt * 4); if ((this.dead -= dt) <= 0) this.spawn(); return; }
    const pos = this.g.position, from = pos.clone().setY(1.55), dir = eye.clone().sub(from), dist = dir.length();
    ray.set(from, dir.normalize()); ray.far = dist;
    const sees = dist < 40 && !ray.intersectObjects(solids, false).length;
    if (sees) { this.alert = 6; for (const o of all) if (o.g.position.distanceTo(pos) < 18) o.alert = Math.max(o.alert, 4); }
    this.alert -= dt; this.cool -= dt;
    if (this.reload > 0) { this.state = 'cover'; if ((this.reload -= dt) <= 0) this.ammo = 20; }
    else if (sees && dist < 22) this.state = 'shoot';
    else this.state = this.alert > 0 ? 'chase' : 'patrol';
    let target = this.goal;
    if (this.state === 'patrol' && pos.distanceTo(target) < 2) this.goal = rnd();
    if (this.state === 'chase') target = eye;
    if (this.state === 'cover') target = covers.reduce((a, b) => a.distanceTo(pos) < b.distanceTo(pos) ? a : b);
    if (this.state === 'shoot') {
      this.t += dt; target = pos.clone().add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(Math.sin(this.t) * 3));
      if (this.cool <= 0) { this.ammo--; this.cool = .5 + Math.random() * .5; if (Math.random() < .7 - dist / 45) shoot(8); if (!this.ammo) this.reload = 2.5; }
    }
    const m = target.clone().sub(pos).setY(0);
    if (m.length() > 1) {
      m.normalize().multiplyScalar(dt * (this.state === 'patrol' ? 1.6 : 3));
      let moved = false;
      if (free(pos.x + m.x, pos.z)) { pos.x += m.x; moved = true; }
      if (free(pos.x, pos.z + m.z)) { pos.z += m.z; moved = true; }
      if (!moved) this.goal = rnd();
      this.legs.forEach((l, i) => l.rotation.x = Math.sin(performance.now() / 110 + i * Math.PI) * .5);
    }
    const look = sees ? eye : target;
    this.g.rotation.y = Math.atan2(look.x - pos.x, look.z - pos.z);
  }
}
