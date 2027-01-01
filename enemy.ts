// Corps 3D et animations des soldats ; la réflexion est dans brain.ts
import { EYE } from './config';
import * as THREE from 'three';
import { scene, shape, G, boxes, solids } from './world';
import { Brain, THROW, World, Vec } from './brain';
import { settings } from './settings';
import { buildSoldier } from './soldier';
import type { Outfit } from './catalog';
import { animate, die, newAnim, Anim } from './soldieranim';
import type { Order, Unit } from './objectives';
import { memory } from './tactics';
import type { Damageable, DamageEvent, DamageResult } from './damage';
export const free = (x: number, z: number, y = 0, r = .4) => !boxes.some(b => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r && b.max.y > y + .4 && b.min.y < y + 1.6);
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
    los(a, b, h) { A.set(a.x, h, a.z); B.set(b.x, h + (b.y ?? 0), b.z).sub(A); ray.far = B.length(); ray.set(A, B.normalize()); return !ray.intersectObjects(solids, false).length; },
  };
}
const squad: Brain[] = [];
export const resetWorld = () => { world = null; }; // à appeler quand le décor change
// une grenade vient de tomber : ceux qui sont proches s'écartent
export function grenadeAt(x: number, z: number) { const w = getWorld(); for (const b of squad) if (Math.hypot(b.x - x, b.z - z) < 7) b.dodge({ x, z }, w); }
export const lineOfSight = (a: Vec, b: Vec) => getWorld().los(a, b, 1.65);
export function noise(x: number, z: number, radius: number) { for (const b of squad) if (Math.hypot(b.x - x, b.z - z) < radius) b.hear({ x, z }); }
// hauteur du triangle d'équipe ; l'étiquette (grade, pseudo) se pose juste au-dessus
const MARK = 2.26, LOW = .45;
export const labelY = (g: THREE.Group, crouch: boolean) => (MARK + .12 - (crouch ? LOW : 0)) * g.scale.y;
const RED = new THREE.MeshBasicMaterial({ color: 0xff2d2d });
export class Enemy implements Damageable {
  // le soldat vient de lâcher une grenade : la partie la fait voler (main.ts)
  static onThrow: (by: Enemy, to: Vec) => void = () => {};
  g = new THREE.Group(); dead = 0; private brain: Brain; private body: ReturnType<typeof buildSoldier>; 
  private flash: THREE.Mesh; private flinch = 0; private kick = 0; private anim: Anim = newAnim(); private fall = 0; private style = 0; private reloadMax = 0; private startle = 0; private calm = true; private lived = false;
  private playerAt: Vec = { x: 0, z: 0 };
  active = false; auto = true; commander = false; tag?: string; private tagMesh!: THREE.Mesh; private saw = false;
  readonly type: number;
  constructor(i: number) {
    this.type = i % 4; this.brain = new Brain(i % 4, Math.floor(i / 4)); squad.push(this.brain);
    this.body = buildSoldier(i % 4, Math.floor(i / 4 + i) % 4, this); this.g.add(this.body.root); this.g.rotation.order = 'YXZ'; this.anim = newAnim(i);
    this.flash = shape(G.rock, 0, 0, 0, 0, .1, .1, .2, this.body.aim); this.flash.material = new THREE.MeshBasicMaterial({ color: 0xffd35a }); this.flash.visible = false;
    const disc = shape(G.cyl, 0x4a402c, 0, .02, 0, .45, .02, .45, this.g);
    const tag = shape(G.cone, 0, 0, MARK, 0, .1, .15, .1, this.g); tag.rotation.x = Math.PI; tag.material = RED;
    // flamme, socle et repère ne doivent pas arrêter les balles
    for (const m of [this.flash, disc, tag]) m.raycast = () => {};
    this.tagMesh = tag; scene.add(this.g); this.retire();
  }
  get mind() { return this.brain; }
  get weapon() { return this.brain.weapon; }
  get crouching() { return this.brain.healing || (this.brain.state === 'couverture' && !this.brain.speed); }
  paint(c: number) { this.tagMesh.material = new THREE.MeshBasicMaterial({ color: c }); this.body.team(c); }
  private aimFlash() { const m = this.body.muzzle(); this.flash.position.set(m.x, m.y, m.z); }
  // détails masqués au loin (optimisation)
  untag() { this.tagMesh.visible = false; }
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
  retire() { this.active = false; this.dead = 0; this.g.visible = false; this.brain.retire(); this.body.throwing(-1); this.body.emote(null); this.body.dress(null); }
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
    if (r.killed && e.source.name === 'Vous' && this.brain.memory) {
      const b = this.brain, a = Math.atan2(this.playerAt.x - b.x, this.playerAt.z - b.z) - b.heading;
      memory.death(b, this.playerAt, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.8);
      for (const o of squad) if (o !== b && o.memory && Math.hypot(o.x - b.x, o.z - b.z) < 18) o.mateDown(this.playerAt);
    }
    if (r.killed) { this.body.throwing(-1); this.dead = 6; this.flash.visible = false; this.kick = 0; this.style = Math.floor(Math.random() * 3); }
  }
  private pose() {
    const b = this.body; this.anim = newAnim(Math.random() * 6); this.calm = true; this.reloadMax = 0;
    for (const o of [b.up, b.aim, b.armL, b.head, ...b.legs, ...b.knees]) o.rotation.set(0, 0, 0);
    b.root.position.y = b.up.position.y = b.aim.position.z = 0; b.throwing(-1);
  }
  lower(angle: number) { this.body.aim.rotation.x = angle; }
  wear(outfit: Outfit | null, mark = true) { this.body.dress(outfit, mark); }
  // avatar d'un joueur distant : aucune IA, positions fournies par le réseau
  puppet(p: { x: number; y: number; z: number; yaw: number }, alive: boolean, crouch: boolean, color: number, firing: boolean, dt: number, weapon = -1, healing = false, show?: { id: string; t: number }, jet?: { air: boolean; vy: number; push: number; land: number }) {
    const yaw = p.yaw + Math.PI, dx = p.x - this.g.position.x, dz = p.z - this.g.position.z, k = Math.hypot(dx, dz) > 3 ? 0 : 1 / Math.max(dt, .001);
    if (!alive) { // chute visible puis disparition du corps
      if (!this.lived) { this.g.visible = false; return; }
      if (!this.fall) this.style = Math.floor(Math.random() * 3);
      this.body.emote(null); this.body.thrust(0); this.fall += dt; this.g.visible = this.fall < 3; this.flash.visible = false; die(this.body, this.g, this.fall, this.style, p.y); return;
    }
    if (this.fall) { this.fall = 0; this.pose(); }
    this.lived = true; this.g.visible = true; this.g.position.set(p.x, p.y, p.z); this.g.rotation.set(0, yaw, 0); this.g.scale.set(1, 1, 1);
    this.body.hold(weapon); this.tagMesh.position.y = MARK - (crouch ? LOW : 0);
    if ((this.tagMesh.material as THREE.MeshBasicMaterial).color.getHex() !== color) this.paint(color);
    if (show) { this.body.emote(show.id, show.t); this.flash.visible = false; return; }
    this.body.emote(null);
    animate(this.body, this.anim, { fwd: (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * k, side: (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * k, crouch, ready: !healing, reload: healing ? this.anim.t % 1 : -1, kick: firing ? .07 : 0, flinch: 0, scan: false, air: !!jet?.air, vy: jet?.vy, kick2: jet?.push, landed: jet?.land }, dt);
    this.body.thrust(jet?.push ?? 0);
    this.aimFlash(); this.flash.visible = firing;
  }
  update(dt: number, eye: THREE.Vector3, alive: boolean, shoot: (d: number) => void, mates = squad) {
    this.playerAt = { x: eye.x, z: eye.z };
    if (!this.active) return;
    if (this.dead) { die(this.body, this.g, 6 - this.dead, this.style, 0); if ((this.dead -= dt) <= 0) { if (this.auto) this.spawn(this.playerAt); else this.retire(); } return; }
    const b = this.brain, dmg = b.update(dt, { x: eye.x, z: eye.z, alive, y: Math.max(0, eye.y - EYE) }, getWorld(), mates, Math.round(settings.diff) - 1);
    if (dmg !== null) { this.kick = .1; shoot(dmg); }
    this.body.hold(b.weapon);
    this.body.throwing(b.throwing > 0 ? 1 - b.throwing / THROW.time : -1);
    if (b.toss) { Enemy.onThrow(this, b.toss); b.toss = null; }
    const dx = b.x - this.g.position.x, dz = b.z - this.g.position.z, k = 1 / Math.max(dt, .001);
    this.g.position.set(b.x, 0, b.z);
    const turn = Math.atan2(Math.sin(b.heading - this.g.rotation.y), Math.cos(b.heading - this.g.rotation.y)); this.g.rotation.y += turn * Math.min(1, dt * 10);
    const h = this.g.rotation.y;
    this.flinch = Math.max(0, this.flinch - dt); this.kick = Math.max(0, this.kick - dt); this.startle = Math.max(0, this.startle - dt);
    const calm = b.state === 'patrouille'; if (this.calm && !calm) this.startle = .35; this.calm = calm; // réaction à la détection
    this.reloadMax = b.reloading > 0 ? Math.max(this.reloadMax, b.reloading) : 0;
    this.g.scale.setScalar(this.commander ? 1.15 : 1); this.tagMesh.position.y = MARK - (this.crouching ? LOW : 0);
    animate(this.body, this.anim, { fwd: (dx * Math.sin(h) + dz * Math.cos(h)) * k, side: (dx * Math.cos(h) - dz * Math.sin(h)) * k, crouch: this.crouching, ready: !b.healing && (b.state === 'combat' || b.sees), reload: b.swapping > 0 ? -1 : b.healing ? this.anim.t % 1 : this.reloadMax ? 1 - b.reloading / this.reloadMax : -1, kick: this.kick, flinch: Math.max(this.flinch, this.startle * .3), scan: (b.state === 'alerte' || b.state === 'recherche') && !b.sees, air: false }, dt);
    this.aimFlash(); this.flash.visible = this.kick > .05;
  }
}
