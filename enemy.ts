// Corps 3D et animations des soldats ; la réflexion est dans brain.ts
import * as THREE from 'three';
import { scene, shape, G, boxes, solids } from './world';
import { Brain, World, Vec } from './brain';
import { settings } from './settings';
import type { Order, Unit } from './objectives';
import type { Damageable, DamageEvent, DamageResult } from './damage';
export const free = (x: number, z: number, y = 0, r = .4) => !boxes.some(b => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r && b.max.y > y + .35 && b.min.y < y + 1.6);
const ray = new THREE.Raycaster(), A = new THREE.Vector3(), B = new THREE.Vector3();
let world: World | null = null;
function getWorld(): World {
  if (world) return world;
  const covers: Vec[] = [];
  for (const b of boxes) { // points de couverture générés autour de tout obstacle assez haut
    if (b.max.y < .9 || b.min.y > .5 || b.max.x - b.min.x > 18 || b.max.z - b.min.z > 18) continue;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    for (const p of [{ x: b.min.x - .8, z: cz }, { x: b.max.x + .8, z: cz }, { x: cx, z: b.min.z - .8 }, { x: cx, z: b.max.z + .8 }]) if (Math.abs(p.x) < 38 && Math.abs(p.z) < 38 && free(p.x, p.z)) covers.push(p);
  }
  const grid = new Map<number, boolean>();
  return world = {
    covers,
    free(x, z) { const k = Math.round(x * 2) * 1000 + Math.round(z * 2); let v = grid.get(k); if (v === undefined) grid.set(k, v = Math.abs(x) < 39 && Math.abs(z) < 39 && free(x, z)); return v; },
    los(a, b, h) { A.set(a.x, h, a.z); B.set(b.x, h, b.z).sub(A); ray.far = B.length(); ray.set(A, B.normalize()); return !ray.intersectObjects(solids, false).length; },
  };
}
const squad: Brain[] = [];
export const resetWorld = () => { world = null; }; // à appeler quand le décor change
export const lineOfSight = (a: Vec, b: Vec) => getWorld().los(a, b, 1.5);
export function noise(x: number, z: number, radius: number) { for (const b of squad) if (Math.hypot(b.x - x, b.z - z) < radius) b.hear({ x, z }); }
const RED = new THREE.MeshBasicMaterial({ color: 0xff2d2d }), GOLD = new THREE.MeshBasicMaterial({ color: 0xffc414 });
const SKINS = [[0x59633f, 0x39422a], [0x8a4b32, 0xb02a24], [0x3f4a2c, 0x6b6a3a], [0x5a6068, 0x2c3138]]; // uniforme, casque
export class Enemy implements Damageable {
  g = new THREE.Group(); dead = 0; private brain: Brain; private up = new THREE.Group(); private rifle = new THREE.Group();
  private legs: THREE.Object3D[] = []; private flash: THREE.Mesh; private walk = 0; private flinch = 0; private kick = 0;
  private playerAt: Vec = { x: 0, z: 0 };
  active = false; auto = true; commander = false; tag?: string; private tagMesh!: THREE.Mesh; private saw = false;
  readonly type: number;
  constructor(i: number) {
    this.type = i % 4; this.brain = new Brain(i % 4); squad.push(this.brain);
    const [uni, helmet] = SKINS[i % 4];
    const p = (parent: THREE.Object3D, g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = shape(g, c, x, y, z, w, h, d, parent); m.userData.enemy = this; return m; };
    for (const x of [-.17, .17]) { const leg = new THREE.Group(); leg.position.set(x, .84, 0); this.g.add(leg); this.legs.push(leg); p(leg, G.box, 0x3d4430, 0, -.4, 0, .24, .8, .27); p(leg, G.box, 0x17130f, 0, -.77, .05, .27, .14, .38); }
    this.g.add(this.up); const u = this.up;
    p(u, G.box, uni, 0, 1.15, 0, .62, .66, .34); p(u, G.box, i % 4 === 3 ? 0x22262c : 0x2b2f22, 0, 1.17, .2, .5, .46, i % 4 === 3 ? .2 : .12); p(u, G.box, 0x46492f, 0, 1.18, -.27, .44, .5, .22);
    p(u, G.ball, 0xa8754f, 0, 1.64, 0, .18, .2, .18); p(u, G.ball, helmet, 0, 1.75, -.02, .25, .17, .26); p(u, G.box, 0x15181a, 0, 1.66, .17, .26, .07, .05);
    for (const x of [-.4, .4]) p(u, G.box, uni, x * .9, 1.18, .2, .15, .15, .5);
    this.rifle.position.set(.1, 1.17, .4); u.add(this.rifle);
    const long = i % 4 === 2 ? 1.35 : .85; p(this.rifle, G.box, 0x111216, 0, 0, .1, .09, .13, long); p(this.rifle, G.box, 0x7a4a25, 0, -.02, -.12, .1, .12, .26);
    this.flash = shape(G.rock, 0, 0, 0, long / 2 + .22, .12, .12, .22, this.rifle); this.flash.material = new THREE.MeshBasicMaterial({ color: 0xffd35a }); this.flash.visible = false;
    const disc = shape(G.cyl, 0x4a402c, 0, .02, 0, .45, .02, .45, this.g);
    const tag = shape(G.cone, 0, 0, 2.3, 0, .13, .22, .13, this.g); tag.rotation.x = Math.PI; tag.material = RED;
    // flamme, socle et repère ne doivent pas arrêter les balles
    for (const m of [this.flash, disc, tag]) m.raycast = () => {};
    this.tagMesh = tag; scene.add(this.g); this.retire();
  }
  get mind() { return this.brain; }
  paint(c: number) { this.tagMesh.material = new THREE.MeshBasicMaterial({ color: c }); }
  sees(p: Vec) { return Math.hypot(p.x - this.x, p.z - this.z) < 40 && getWorld().los(this.brain, p, 1.5); }
  get alert() { return this.brain.state === 'patrouille' ? 0 : 1; }
  get kind() { return this.brain.c.name; }
  get name() { return this.commander ? 'Commandant' : `Soldat ${this.kind}`; }
  get health() { return this.brain.health; }
  get x() { return this.brain.x; }
  get z() { return this.brain.z; }
  forget() { this.brain.forget(); }
  // retiré du champ de bataille (réserve réutilisable, rien n'est recréé)
  retire() { this.active = false; this.dead = 0; this.g.visible = false; this.brain.retire(); }
  private place(p: Vec) {
    this.brain.spawn(p); this.active = true; this.dead = 0; this.saw = false; this.g.visible = true;
    this.g.rotation.set(0, 0, 0); this.g.position.set(p.x, 0, p.z); this.up.rotation.set(0, 0, 0); this.g.scale.set(1, 1, 1);
  }
  // apparition aléatoire (match à mort), jamais à moins de 18 m du joueur
  spawn(avoid?: Vec) {
    let p: Vec, tries = 0; do p = { x: Math.round((Math.random() - .5) * 64), z: Math.round(-34 + Math.random() * 42) }; while (!free(p.x, p.z) || (avoid && tries++ < 40 && Math.hypot(p.x - avoid.x, p.z - avoid.z) < 18));
    this.auto = true; this.commander = false; this.tag = undefined; this.tagMesh.material = RED; this.place(p);
  }
  // apparition demandée par un objectif
  deploy(u: Unit) {
    let p: Vec = { x: u.x, z: u.z };
    for (let r = 1; !free(p.x, p.z) && r < 8; r++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(u.x + dx * r, u.z + dz * r)) { p = { x: u.x + dx * r, z: u.z + dz * r }; break; }
    this.auto = false; this.commander = !!u.commander; this.tag = u.tag; this.tagMesh.material = u.commander ? GOLD : RED;
    this.place(p); this.brain.setOrder(u.order ?? null); this.brain.bonus = u.level ?? 0;
    if (u.commander) this.brain.health.reset(220);
  }
  order(o: Order) { if (this.active && !this.dead) this.brain.setOrder(o); }
  alertTo(p: Vec) { this.brain.hear(p); }
  get holding() { return this.brain.order?.type === 'hold'; }
  // true une seule fois quand le soldat repère le joueur
  spotted() { const s = this.brain.sees, first = s && !this.saw; this.saw = s; return first; }
  onDamage(e: DamageEvent, r: DamageResult) {
    this.flinch = .2; this.brain.react(e.source.name === 'Vous' ? this.playerAt : e.point);
    if (r.killed) { this.dead = 6; this.flash.visible = false; this.kick = 0; }
  }
  // avatar d'un joueur distant : aucune IA, positions fournies par le réseau
  puppet(p: { x: number; y: number; z: number; yaw: number }, alive: boolean, crouch: boolean, color: number, firing: boolean, dt: number) {
    const moved = Math.hypot(p.x - this.g.position.x, p.z - this.g.position.z); this.g.visible = alive;
    this.g.position.set(p.x, p.y, p.z); this.g.rotation.set(0, p.yaw + Math.PI, 0); this.g.scale.set(1, crouch ? .7 : 1, 1); this.up.rotation.x = 0; this.rifle.rotation.x = 0;
    this.walk += moved * 2.6; const swing = moved > .005 ? Math.sin(this.walk) * .6 : 0; this.legs[0].rotation.x = swing; this.legs[1].rotation.x = -swing;
    this.flash.visible = firing; if ((this.tagMesh.material as THREE.MeshBasicMaterial).color.getHex() !== color) this.paint(color);
  }
  update(dt: number, eye: THREE.Vector3, alive: boolean, shoot: (d: number) => void, mates = squad) {
    this.playerAt = { x: eye.x, z: eye.z };
    if (!this.active) return;
    if (this.dead) { this.g.rotation.x = Math.max(-1.55, this.g.rotation.x - dt * 4.5); if ((this.dead -= dt) <= 0) { if (this.auto) this.spawn(this.playerAt); else this.retire(); } return; }
    const b = this.brain, dmg = b.update(dt, { x: eye.x, z: eye.z, alive }, getWorld(), mates, Math.round(settings.diff) - 1);
    if (dmg !== null) { this.kick = .1; shoot(dmg); }
    this.g.position.set(b.x, 0, b.z);
    const turn = Math.atan2(Math.sin(b.heading - this.g.rotation.y), Math.cos(b.heading - this.g.rotation.y)); this.g.rotation.y += turn * Math.min(1, dt * 10);
    this.walk += dt * b.speed * 2.6; const swing = b.speed ? Math.sin(this.walk) * (b.speed > 2.5 ? .8 : .45) : 0;
    this.legs[0].rotation.x = swing; this.legs[1].rotation.x = -swing;
    this.flinch = Math.max(0, this.flinch - dt); this.kick = Math.max(0, this.kick - dt);
    const crouch = b.state === 'couverture' && !b.speed, size = this.commander ? 1.15 : 1; this.g.scale.x = this.g.scale.z = size; this.g.scale.y += ((crouch ? .7 : 1) * size - this.g.scale.y) * Math.min(1, dt * 8);
    this.up.rotation.x = (b.speed > 2.5 && !b.sees ? .2 : 0) - this.flinch * 1.8;
    const ready = b.state === 'combat' || b.sees;
    this.rifle.rotation.x += ((b.reloading > 0 ? .9 : ready ? 0 : .55) - this.rifle.rotation.x) * Math.min(1, dt * 9);
    this.rifle.position.z = .4 - this.kick * .8; this.flash.visible = this.kick > .05;
  }
}
