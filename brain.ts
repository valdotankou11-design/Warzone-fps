// Cerveau des soldats : aucune dépendance au rendu (réutilisable en multijoueur)
import { Health } from './health';
import type { Order } from './objectives';
export type Vec = { x: number; z: number };
export type World = { free(x: number, z: number): boolean; los(a: Vec, b: Vec, h: number): boolean; covers: Vec[] };
export type State = 'patrouille' | 'alerte' | 'combat' | 'recherche' | 'couverture' | 'repli' | 'mort';
export const CLASSES = [
  { name: 'Standard', hp: 100, speed: 3.2, range: 16, acc: .5, dmg: 8, mag: 24, burst: 3, pause: .9, cover: .4, flee: .3 },
  { name: 'Agressif', hp: 90, speed: 4.6, range: 6, acc: .42, dmg: 8, mag: 30, burst: 5, pause: .6, cover: .1, flee: .12 },
  { name: 'Précision', hp: 70, speed: 2.8, range: 30, acc: .75, dmg: 24, mag: 5, burst: 1, pause: 2.2, cover: .5, flee: .5 },
  { name: 'Défensif', hp: 140, speed: 2.5, range: 14, acc: .5, dmg: 9, mag: 30, burst: 4, pause: 1.1, cover: .85, flee: .2 },
];
export const LEVELS = [{ acc: .55, react: 1.4, sight: 28, rate: 1.5, smart: .5 }, { acc: .8, react: .8, sight: 38, rate: 1, smart: .8 }, { acc: 1, react: .45, sight: 46, rate: .75, smart: 1 }];
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
const N = 79, cell = (v: number) => Math.max(0, Math.min(N - 1, Math.round(v) + 39));
// recherche de chemin (parcours en largeur sur une grille de 1 m)
export function findPath(w: World, from: Vec, to: Vec): Vec[] {
  const s = cell(from.z) * N + cell(from.x), t = cell(to.z) * N + cell(to.x), prev = new Int32Array(N * N).fill(-1), q = [s];
  prev[s] = s; let best = s, bd = 1e9;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % N, cz = (c / N) | 0, d = Math.hypot(cx - t % N, cz - ((t / N) | 0));
    if (d < bd) { bd = d; best = c; } if (c === t) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = cx + dx, z = cz + dz, n = z * N + x;
      if (x < 0 || z < 0 || x >= N || z >= N || prev[n] >= 0 || !w.free(x - 39, z - 39)) continue;
      if (dx && dz && (!w.free(x - 39, cz - 39) || !w.free(cx - 39, z - 39))) continue;
      prev[n] = c; q.push(n);
    }
  }
  const path: Vec[] = []; for (let c = best; c !== s; c = prev[c]) path.unshift({ x: c % N - 39, z: ((c / N) | 0) - 39 });
  return path;
}
export class Brain {
  x = 0; z = 0; heading = 0; readonly health = new Health(); ammo = 0; state: State = 'patrouille'; home: Vec = { x: 0, z: 0 };
  order: Order | null = null; bonus = 0; // consigne liée à l'objectif, difficulté de vague
  known: Vec | null = null; goal: Vec | null = null; path: Vec[] = []; sees = false; speed = 0; reloading = 0;
  private aware = 0; private think = Math.random() * .2; private plan = 0; private timer = 0; private cool = 1; private left = 0; private lost = 9;
  constructor(public kind: number) {}
  get c() { return CLASSES[this.kind]; }
  spawn(p: Vec) { this.x = p.x; this.z = p.z; this.home = { ...p }; this.health.reset(this.c.hp); this.ammo = this.c.mag; this.state = 'patrouille'; this.known = this.goal = null; this.path = []; this.aware = this.reloading = this.timer = 0; this.lost = 9; this.sees = false; this.order = null; this.bonus = 0; }
  setOrder(o: Order | null) { this.order = o ? { ...o } : null; if (o) this.home = { x: o.x, z: o.z }; this.goal = null; this.path = []; }
  retire() { this.state = 'mort'; this.speed = 0; this.sees = false; this.goal = this.known = null; this.path = []; }
  hear(p: Vec) { if (this.state === 'mort' || this.sees) return; this.known = { x: p.x + Math.random() * 4 - 2, z: p.z + Math.random() * 4 - 2 }; if (this.state === 'patrouille' || this.state === 'recherche') { this.state = 'alerte'; this.timer = 5; } }
  // réaction à un impact ; la perte de santé est faite par le DamageSystem
  react(from: Vec) {
    if (this.state === 'mort') return;
    if (this.health.dead) { this.state = 'mort'; this.speed = 0; this.sees = false; this.goal = null; this.path = []; return; }
    this.known = { x: from.x, z: from.z }; this.aware = 1; this.cool = Math.max(this.cool, .35);
    if (this.health.hp < this.c.hp * this.c.flee) { this.state = 'repli'; this.goal = null; this.timer = 4; }
    else if (Math.random() < this.c.cover && this.state !== 'couverture') { this.state = 'couverture'; this.goal = null; this.timer = 3; }
    else if (this.state === 'patrouille') this.state = 'alerte', this.timer = 4;
  }
  // le joueur vient de réapparaître : on oublie sa dernière position
  forget() { if (this.state === 'mort') return; this.state = 'patrouille'; this.known = this.goal = null; this.path = []; this.aware = 0; this.sees = false; this.lost = 9; this.cool = 1; }
  private go(p: Vec) { if (!this.goal || dist(this.goal, p) > 2) { this.goal = { ...p }; this.plan = 0; } }
  private hide(w: World, threat: Vec, squad: Brain[], away: boolean) {
    let best: Vec | null = null, score = 1e9;
    for (const p of w.covers) {
      const d = dist(this, p); if (d > 16 || d >= score || (away && dist(p, threat) < dist(this, threat))) continue;
      if (squad.some(o => o !== this && o.goal && dist(o.goal, p) < 2.5) || w.los(p, threat, 1)) continue;
      best = p; score = d;
    }
    return best;
  }
  // renvoie les dégâts infligés au joueur (0 = tir manqué), ou null si aucun tir
  update(dt: number, player: Vec & { alive: boolean }, w: World, squad: Brain[], level: number): number | null {
    if (this.state === 'mort') return null;
    const L = LEVELS[Math.min(LEVELS.length - 1, level + this.bonus)], c = this.c, o = this.order; let shot: number | null = null;
    this.cool -= dt; this.plan -= dt; this.timer -= dt;
    if (this.reloading > 0 && (this.reloading -= dt) <= 0) this.ammo = c.mag;
    if ((this.think -= dt) <= 0) {
      this.think = .15; const d = dist(this, player);
      let a = Math.atan2(player.x - this.x, player.z - this.z) - this.heading; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const fov = this.state === 'patrouille' ? 1.05 : 2.2, range = L.sight * (this.kind === 2 ? 1.3 : 1);
      const view = player.alive && d < range && (a < fov || d < 4) && w.los(this, player, 1.5);
      this.aware = view ? Math.min(1, this.aware + .15 / (L.react * (d < 8 ? .4 : 1))) : Math.max(0, this.aware - .08);
      this.sees = view && this.aware >= 1;
      if (view && !this.sees && this.state === 'patrouille') { this.state = 'alerte'; this.timer = 3; this.known = { x: player.x, z: player.z }; }
      if (this.sees) {
        this.known = { x: player.x, z: player.z }; this.lost = 0;
        if (this.state !== 'couverture' && this.state !== 'repli') this.state = 'combat';
        for (const o of squad) if (o !== this && dist(o, this) < 22) o.hear(player); // alerte partagée
      }
    }
    if (!this.sees) this.lost += dt;
    const k = this.known;
    if (this.state === 'patrouille') {
      if (!this.goal || dist(this, this.goal) < 1.5 || (!this.path.length && this.plan > 0)) { const r = o ? o.r * .6 : this.kind === 3 ? 4 : 14; this.go({ x: this.home.x + (Math.random() - .5) * r * 2, z: this.home.z + (Math.random() - .5) * r * 2 }); if (!w.free(this.goal!.x, this.goal!.z)) this.goal = null; }
    } else if (this.state === 'alerte') { // les assaillants avancent même en alerte, les autres s'arrêtent pour guetter
      if (o?.type === 'attack') { if (dist(this, o) > o.r * .7) this.go(o); } else { this.goal = null; this.path = []; }
      if (this.timer <= 0) this.state = 'recherche', this.timer = 12; }
    else if (this.state === 'recherche') {
      // un soldat en consigne ne poursuit pas loin de son objectif
      if (o && (o.type === 'attack' || (k && dist(k, o) > o.r + 8))) this.go(o);
      else if (k && this.kind !== 3) this.go(k);
      if (!k || this.timer <= 0 || dist(this, k) < 2) { this.state = 'patrouille'; this.known = this.goal = null; }
    } else if (this.state === 'combat' && k) {
      const d = dist(this, k);
      if (this.lost > 1.5) { this.state = 'recherche'; this.timer = 12; }
      else if (this.timer <= 0 || !this.goal) { // repositionnement : distance idéale + pas de côté
        this.timer = 1 + Math.random() * 1.5;
        const to = (d - c.range) * L.smart, side = (Math.random() - .5) * 8, ux = (k.x - this.x) / (d || 1), uz = (k.z - this.z) / (d || 1);
        const p = { x: this.x + ux * to - uz * side, z: this.z + uz * to + ux * side };
        if (o?.type === 'attack' && dist(this, o) > o.r && (this.kind !== 1 || d > 14)) this.go(o); // avancer en tirant
        else if ((o?.type === 'hold' && dist(p, o) > o.r + 3) || (o?.type === 'attack' && dist(this, o) <= o.r && dist(p, o) > o.r)) this.go(o);
        else if (!o && this.kind === 3 && dist(p, this.home) > 9) this.go(this.home); else if (w.free(p.x, p.z)) this.go(p);
      }
    } else if ((this.state === 'couverture' || this.state === 'repli') && k) {
      if (!this.goal) this.go(this.hide(w, k, squad, this.state === 'repli') ?? { x: this.x * 2 - k.x, z: this.z * 2 - k.z });
      if (this.timer <= 0 && this.reloading <= 0) { this.state = this.lost < 3 ? 'combat' : 'recherche'; this.goal = null; this.timer = this.state === 'combat' ? 0 : 10; }
    }
    if (this.sees && player.alive && this.cool <= 0 && this.reloading <= 0 && this.state !== 'repli') {
      if (this.ammo > 0) {
        this.ammo--; if (this.left <= 0) this.left = c.burst; this.left--;
        this.cool = this.left > 0 ? .14 : c.pause * L.rate * (.7 + Math.random() * .6);
        const d = dist(this, player), chance = c.acc * L.acc * Math.max(.15, 1 - d / 55);
        shot = Math.random() < chance ? c.dmg : 0;
      }
      if (this.ammo <= 0) { this.reloading = 2.2; this.state = 'couverture'; this.goal = null; this.timer = 2.2; }
    }
    // déplacement
    this.speed = 0;
    if (this.goal) {
      if (this.plan <= 0) { this.plan = .8 + Math.random() * .4; this.path = findPath(w, this, this.goal); }
      const n = this.path[0];
      if (n) {
        const d = dist(this, n), v = c.speed * (this.state === 'patrouille' && !(o?.type === 'attack' && dist(this, o) > o.r) ? .45 : 1), step = Math.min(d, v * dt);
        if (d < .15) this.path.shift();
        else { this.x += (n.x - this.x) / d * step; this.z += (n.z - this.z) / d * step; this.speed = v; if (!this.sees) this.heading = Math.atan2(n.x - this.x, n.z - this.z); }
      }
    }
    for (const o of squad) { const d = dist(this, o); if (o !== this && o.state !== 'mort' && d > 0 && d < 1.2) { const x = this.x + (this.x - o.x) / d * dt, z = this.z + (this.z - o.z) / d * dt; if (w.free(x, z)) this.x = x, this.z = z; } }
    if (this.sees || (this.state === 'alerte' && k)) this.heading = Math.atan2(k!.x - this.x, k!.z - this.z);
    return shot;
  }
}
