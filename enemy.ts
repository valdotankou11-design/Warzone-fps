// Corps 3D et animations des soldats ; la réflexion est dans brain.ts
import * as THREE from 'three';
import { scene, shape, G, boxes, solids } from './world';
import { Brain, World, Vec } from './brain';
import { settings } from './settings';
import { buildSoldier } from './soldier';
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
const RED = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
export class Enemy implements Damageable {
  g = new THREE.Group(); dead = 0; private brain: Brain; private body: ReturnType<typeof buildSoldier>; private clock = 0;
  private flash: THREE.Mesh; private walk = 0; private flinch = 0; private kick = 0;
  private playerAt: Vec = { x: 0, z: 0 };
  active = false; auto = true; commander = false; tag?: string; private tagMesh!: THREE.Mesh; private saw = false;
  readonly type: number;
  constructor(i: number) {
    this.type = i % 4; this.brain = new Brain(i % 4); squad.push(this.brain);
    this.body = buildSoldier(i % 4, Math.floor(i / 4 + i) % 4, this); this.g.add(this.body.root); this.clock = i;
    this.flash = shape(G.rock, 0, 0, 0, 0, .1, .1, .2, this.body.aim); this.flash.material = new THREE.MeshBasicMaterial({ color: 0xffd35a }); this.flash.visible = false;
    const disc = shape(G.cyl, 0x4a402c, 0, .02, 0, .45, .02, .45, this.g);
    const tag = shape(G.cone, 0, 0, 2.3, 0, .13, .22, .13, this.g); tag.rotation.x = Math.PI; tag.material = RED;
    // flamme, socle et repère ne doivent pas arrêter les balles
    for (const m of [this.flash, disc, tag]) m.raycast = () => {};
    this.tagMesh = tag; scene.add(this.g); this.retire();
  }
  get mind() { return this.brain; }
  paint(c: number) { this.tagMesh.material = new THREE.MeshBasicMaterial({ color: c }); this.body.team(c); }
  private aimFlash() { const m = this.body.muzzle(); this.flash.position.set(m.x, m.y, m.z); }
  // détails masqués au loin (optimisation)
  lod(eye: { x: number; z: number }) { this.body.extra.visible = Math.hypot(this.g.position.x - eye.x, this.g.position.z - eye.z) < 28; }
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
    this.g.rotation.set(0, 0, 0); this.g.position.set(p.x, 0, p.z); this.g.scale.set(1, 1, 1); this.pose();
  }
  // apparition aléatoire (match à mort), jamais à moins de 18 m du joueur
  spawn(avoid?: Vec) {
    let p: Vec, tries = 0; do p = { x: Math.round((Math.random() - .5) * 64), z: Math.round(-34 + Math.random() * 42) }; while (!free(p.x, p.z) || (avoid && tries++ < 40 && Math.hypot(p.x - avoid.x, p.z - avoid.z) < 18));
    this.auto = true; this.commander = false; this.tag = undefined; this.paint(0xff2d2d); this.place(p);
  }
  // apparition demandée par un objectif
  deploy(u: Unit) {
    let p: Vec = { x: u.x, z: u.z };
    for (let r = 1; !free(p.x, p.z) && r < 8; r++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(u.x + dx * r, u.z + dz * r)) { p = { x: u.x + dx * r, z: u.z + dz * r }; break; }
    this.auto = false; this.commander = !!u.commander; this.tag = u.tag; this.paint(u.commander ? 0xffc414 : 0xff2d2d);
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
  private pose() { const b = this.body; b.up.rotation.set(0, 0, 0); b.up.position.set(0, 0, 0); b.aim.rotation.set(0, 0, 0); b.aim.position.z = 0; for (const o of [...b.legs, ...b.knees]) o.rotation.x = 0; }
  // marche : hanches et genoux, léger rebond du buste ; à l'arrêt, respiration
  private gait(dt: number, speed: number, moving: number) {
    const b = this.body; this.clock += dt;
    const swing = moving ? Math.sin(this.walk) * (speed > 2.5 ? .75 : .45) : 0;
    b.legs[0].rotation.x = swing; b.legs[1].rotation.x = -swing;
    b.knees[0].rotation.x = moving ? Math.max(0, Math.sin(this.walk + 1.6)) * (speed > 2.5 ? 1 : .55) : 0;
    b.knees[1].rotation.x = moving ? Math.max(0, -Math.sin(this.walk + 1.6)) * (speed > 2.5 ? 1 : .55) : 0;
    b.up.position.y = moving ? Math.abs(Math.cos(this.walk)) * .035 : Math.sin(this.clock * 1.8) * .006;
    b.up.rotation.y = moving ? Math.sin(this.walk) * .06 : 0;
  }
  lower(angle: number) { this.body.aim.rotation.x = angle; }
  // avatar d'un joueur distant : aucune IA, positions fournies par le réseau
  puppet(p: { x: number; y: number; z: number; yaw: number }, alive: boolean, crouch: boolean, color: number, firing: boolean, dt: number, weapon = -1) {
    const moved = Math.hypot(p.x - this.g.position.x, p.z - this.g.position.z); this.g.visible = alive;
    this.g.position.set(p.x, p.y, p.z); this.g.rotation.set(0, p.yaw + Math.PI, 0); this.g.scale.set(1, crouch ? .7 : 1, 1);
    this.body.up.rotation.x = 0; this.body.aim.rotation.x = 0; this.body.aim.position.z = firing ? -.05 : 0; this.body.hold(weapon);
    this.walk += moved * 2.6; this.gait(dt, moved / Math.max(dt, .001), moved > .005 ? 1 : 0);
    this.aimFlash(); this.flash.visible = firing; if ((this.tagMesh.material as THREE.MeshBasicMaterial).color.getHex() !== color) this.paint(color);
  }
  update(dt: number, eye: THREE.Vector3, alive: boolean, shoot: (d: number) => void, mates = squad) {
    this.playerAt = { x: eye.x, z: eye.z };
    if (!this.active) return;
    if (this.dead) { this.body.aim.rotation.x = Math.min(1.1, this.body.aim.rotation.x + dt * 4); this.body.knees[0].rotation.x = Math.min(.7, this.body.knees[0].rotation.x + dt * 3); this.g.rotation.x = Math.max(-1.55, this.g.rotation.x - dt * 4.5); if ((this.dead -= dt) <= 0) { if (this.auto) this.spawn(this.playerAt); else this.retire(); } return; }
    const b = this.brain, dmg = b.update(dt, { x: eye.x, z: eye.z, alive }, getWorld(), mates, Math.round(settings.diff) - 1);
    if (dmg !== null) { this.kick = .1; shoot(dmg); }
    this.g.position.set(b.x, 0, b.z);
    const turn = Math.atan2(Math.sin(b.heading - this.g.rotation.y), Math.cos(b.heading - this.g.rotation.y)); this.g.rotation.y += turn * Math.min(1, dt * 10);
    this.walk += dt * b.speed * 2.6; this.gait(dt, b.speed, b.speed ? 1 : 0);
    this.flinch = Math.max(0, this.flinch - dt); this.kick = Math.max(0, this.kick - dt);
    const crouch = b.state === 'couverture' && !b.speed, size = this.commander ? 1.15 : 1; this.g.scale.x = this.g.scale.z = size; this.g.scale.y += ((crouch ? .7 : 1) * size - this.g.scale.y) * Math.min(1, dt * 8);
    const model = this.body;
    model.up.rotation.x = (b.speed > 2.5 && !b.sees ? .2 : 0) - this.flinch * 1.8;
    const ready = b.state === 'combat' || b.sees;
    // arme basse en patrouille, relevée en combat, inclinée pendant le rechargement
    model.aim.rotation.x += ((b.reloading > 0 ? .55 : ready ? 0 : .42) - model.aim.rotation.x) * Math.min(1, dt * 9);
    model.aim.rotation.z = b.reloading > 0 ? Math.sin(this.clock * 9) * .07 : 0;
    model.aim.position.z = -this.kick * .7; this.aimFlash(); this.flash.visible = this.kick > .05;
  }
}
