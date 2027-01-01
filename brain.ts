// Cerveau des soldats : aucune dépendance au rendu (réutilisable en multijoueur)
import { Health } from './health';
import type { Order } from './objectives';
import { memory, TacticalMemory, Role } from './tactics';
export type Vec = { x: number; z: number; y?: number };
export type World = { free(x: number, z: number): boolean; los(a: Vec, b: Vec, h: number): boolean; covers: Vec[] };
export type State = 'patrouille' | 'alerte' | 'combat' | 'recherche' | 'couverture' | 'repli' | 'mort';
export const CLASSES = [
  { name: 'Standard', hp: 100, speed: 3.2, range: 16, acc: .5, dmg: 8, mag: 24, burst: 3, pause: .9, cover: .4, flee: .3 },
  { name: 'Agressif', hp: 90, speed: 4.6, range: 6, acc: .42, dmg: 8, mag: 30, burst: 5, pause: .6, cover: .1, flee: .12 },
  { name: 'Précision', hp: 70, speed: 2.8, range: 30, acc: .75, dmg: 24, mag: 5, burst: 1, pause: 2.2, cover: .5, flee: .5 },
  { name: 'Défensif', hp: 140, speed: 2.5, range: 14, acc: .5, dmg: 9, mag: 30, burst: 4, pause: 1.1, cover: .85, flee: .2 },
];
// dotations [arme principale, arme d'appoint] par classe ; indices de weapons (config.ts)
export const LOADOUTS: [number, number][][] = [[[0, 1], [4, 1]], [[5, 7], [5, 7]], [[2, 9], [6, 9]], [[8, 1], [8, 9]]];
// comportement de tir des armes d'appoint (l'arme principale garde les valeurs de la classe)
export const SIDEARMS: Record<number, { mag: number; burst: number; gap: number; pause: number; dmg: number; acc: number; falloff?: number }> = {
  1: { mag: 12, burst: 2, gap: .22, pause: .6, dmg: 7, acc: .95 },
  9: { mag: 7, burst: 1, gap: .4, pause: .85, dmg: 17, acc: .8 },
  7: { mag: 8, burst: 2, gap: .45, pause: .8, dmg: 24, acc: 1.5, falloff: 20 },
};
export const THROW = { time: 1.05, release: .35, min: 9, max: 24 };
export const LEVELS = [{ acc: .55, react: 1.4, sight: 28, rate: 1.5, smart: .5 }, { acc: .8, react: .8, sight: 38, rate: 1, smart: .8 }, { acc: 1, react: .45, sight: 46, rate: .75, smart: 1 }];
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
const N = 79, cell = (v: number) => Math.max(0, Math.min(N - 1, Math.round(v) + 39));
// recherche de chemin (A* sur une grille de 1 m) ; risk ajoute un surcoût aux cases dangereuses
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export function findPath(w: World, from: Vec, to: Vec, risk?: (p: Vec) => number): Vec[] {
  const s = cell(from.z) * N + cell(from.x), t = cell(to.z) * N + cell(to.x), tx = t % N, tz = (t / N) | 0;
  const prev = new Int32Array(N * N).fill(-1), cost = new Float32Array(N * N).fill(1e9), heap: [number, number][] = [];
  const push = (f: number, c: number) => { let i = heap.push([f, c]) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= f) break; heap[i] = heap[up]; heap[up] = [f, c]; i = up; } };
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) { let i = 0; for (;;) { let j = i * 2 + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++; if (heap[j][0] >= last[0]) break; heap[i] = heap[j]; i = j; } heap[i] = last; }
    return top[1];
  };
  const done = new Uint8Array(N * N); prev[s] = s; cost[s] = 0; push(0, s); let best = s, bd = 1e9;
  while (heap.length) {
    const c = pop(); if (done[c]) continue; done[c] = 1;
    const cx = c % N, cz = (c / N) | 0, d = Math.hypot(cx - tx, cz - tz);
    if (d < bd) { bd = d; best = c; } if (c === t) break;
    for (const [dx, dz, len] of STEPS) {
      const x = cx + dx, z = cz + dz, n = z * N + x;
      if (x < 0 || z < 0 || x >= N || z >= N || done[n] || !w.free(x - 39, z - 39)) continue;
      if (dx && dz && (!w.free(x - 39, cz - 39) || !w.free(cx - 39, z - 39))) continue;
      const g = cost[c] + len * (1 + (risk ? Math.min(6, risk({ x: x - 39, z: z - 39 })) * 1.5 : 0));
      if (g < cost[n]) { cost[n] = g; prev[n] = c; push(g + Math.hypot(x - tx, z - tz), n); }
    }
  }
  const path: Vec[] = []; for (let c = best; c !== s; c = prev[c]) path.unshift({ x: c % N - 39, z: ((c / N) | 0) - 39 });
  return path;
}
// portée de vue réduite par la nuit et le mauvais temps (réglée par la partie)
export const visibility = { k: 1 };
export class Brain {
  x = 0; z = 0; heading = 0; readonly health = new Health(); ammo = 0; spare = Infinity; dry = false; healing = false; sinceHit = 99; waited = 0; state: State = 'patrouille'; home: Vec = { x: 0, z: 0 };
  order: Order | null = null; bonus = 0; // consigne liée à l'objectif, difficulté de vague
  known: Vec | null = null; goal: Vec | null = null; path: Vec[] = []; sees = false; speed = 0; reloading = 0; idle = 0;
  memory: TacticalMemory | null = memory; role: Role = 'assaut'; side = 1; dodging = 0; // memory = null : allié du joueur, rien à apprendre sur lui
  private watched = 0; private called = false; private fled = -99; private glance = 0; private scout = Math.random() < .34;
  private aware = 0; private think = Math.random() * .2; private plan = 0; private timer = 0; private cool = 1; private left = 0; private lost = 9;
  slot = 0; ammoSide = 0; swapping = 0; nades = 0; throwing = 0; threw = 99; toss: Vec | null = null; private aimAt: Vec | null = null; private still = 0;
  constructor(public kind: number, public variant = 0) { this.arm(); }
  get c() { return CLASSES[this.kind]; }
  get loadout() { return LOADOUTS[this.kind][this.variant % LOADOUTS[this.kind].length]; }
  get weapon() { return this.loadout[this.slot]; }
  private arm() { this.idle = 0; this.slot = 0; this.ammoSide = SIDEARMS[this.loadout[1]].mag; this.swapping = this.throwing = 0; this.threw = 99; this.toss = this.aimAt = null; this.still = 0; this.nades = this.kind === 2 ? 1 : 2; }
  private draw(slot: number) { if (slot === this.slot) return; this.slot = slot; this.swapping = .55; this.left = 0; this.reloading = 0; }
  // arme adaptée à la situation : distance, chargeur vide, réserve épuisée
  private choose(d: number) {
    if (this.swapping > 0 || this.throwing > 0) return;
    if (this.dry) return this.draw(1);
    const near = this.kind === 2 ? 9 : this.kind === 1 ? 8 : 0;
    if (this.sees && near && d < near) return this.draw(1);
    if (this.sees && !near && this.slot === 0 && this.ammo <= 0 && d < 18 && this.ammoSide > 0) return this.draw(1);
    if (this.slot === 1 && (near ? d > near + 4 || (!this.sees && this.lost > 1.5) : !this.sees && this.lost > 1.5)) this.draw(0);
  }
  // grenade : cible retranchée (vue puis perdue) ou immobile, sans allié à proximité
  private considerNade(k: Vec, squad: Brain[], smart: number) {
    if (this.nades <= 0 || this.throwing > 0 || this.healing || this.threw < 9 || smart < .5 || this.dodging > 0) return;
    if (this.state !== 'combat' && this.state !== 'recherche' && this.state !== 'couverture') return;
    const d = dist(this, k); if (d < THROW.min || d > THROW.max) return;
    const chance = !this.sees && this.lost > .8 && this.lost < 6 ? .07 : this.sees && this.still > 3.5 ? .045 : 0;
    if (Math.random() >= chance * smart || squad.some(o => o !== this && o.state !== 'mort' && (dist(o, k) < 7 || o.threw < 6 || o.throwing > 0))) return;
    const err = 2.6 - smart * 1.6;
    this.throwing = THROW.time; this.threw = 0; this.nades--; this.aimAt = { x: k.x + (Math.random() - .5) * err * 2, z: k.z + (Math.random() - .5) * err * 2 };
    this.heading = Math.atan2(k.x - this.x, k.z - this.z); this.goal = null; this.path = [];
  }
  spawn(p: Vec) { this.x = p.x; this.z = p.z; this.home = { ...p }; this.health.reset(this.c.hp); this.ammo = this.c.mag; this.spare = Infinity; this.dry = false; this.healing = false; this.sinceHit = 99; this.waited = 0; this.state = 'patrouille'; this.known = this.goal = null; this.path = []; this.aware = this.reloading = this.timer = 0; this.lost = 9; this.sees = false; this.order = null; this.bonus = 0; this.role = 'assaut'; this.dodging = this.watched = 0; this.called = false; this.fled = -99; this.memory = memory; this.arm(); }
  setOrder(o: Order | null) { this.order = o ? { ...o } : null; if (o) this.home = { x: o.x, z: o.z }; this.goal = null; this.path = []; }
  retire() { this.state = 'mort'; this.throwing = 0; this.toss = null; this.speed = 0; this.sees = false; this.goal = this.known = null; this.path = []; }
  hear(p: Vec) { if (this.state === 'mort' || this.sees) return; this.known = { x: p.x + Math.random() * 4 - 2, z: p.z + Math.random() * 4 - 2 }; if (this.state === 'patrouille' || this.state === 'recherche') { this.state = 'alerte'; this.timer = 5; } }
  // réaction à un impact ; la perte de santé est faite par le DamageSystem
  react(from: Vec) {
    if (this.state === 'mort') return;
    if (this.health.dead) { this.state = 'mort'; this.throwing = 0; this.toss = null; this.speed = 0; this.sees = false; this.goal = null; this.path = []; return; }
    this.sinceHit = 0; this.known = { x: from.x, z: from.z }; this.aware = 1; this.cool = Math.max(this.cool, .35);
    if (this.health.hp < this.c.hp * this.c.flee) { this.state = 'repli'; this.goal = null; this.timer = 4; }
    else if (Math.random() < this.c.cover && this.state !== 'couverture') { this.state = 'couverture'; this.goal = null; this.timer = 3; }
    else if (this.state === 'patrouille') this.state = 'alerte', this.timer = 4;
  }
  // le joueur vient de réapparaître : on oublie sa dernière position
  forget() { if (this.state === 'mort') return; this.state = 'patrouille'; this.known = this.goal = null; this.path = []; this.aware = 0; this.sees = false; this.lost = 9; this.cool = 1; }
  private go(p: Vec) { if (!this.goal || dist(this.goal, p) > 2) { this.goal = { ...p }; this.plan = 0; } }
  // blessé avec une trousse : se mettre à l'abri de la dernière menace connue
  takeCover() { if (this.state === 'mort' || !this.known || this.dodging > 0 || this.state === 'repli') return; this.state = 'repli'; this.goal = null; this.timer = 1; }
  // grenade à proximité : on s'écarte, quel que soit l'ordre en cours
  dodge(g: Vec, w: World) {
    const d = dist(this, g); if (this.state === 'mort' || d > 7) return false;
    const base = Math.atan2(this.x - g.x, this.z - g.z);
    for (const turn of [0, .7, -.7, 1.4, -1.4, 2.2, -2.2]) {
      const p = { x: this.x + Math.sin(base + turn) * (9 - d), z: this.z + Math.cos(base + turn) * (9 - d) };
      if (!w.free(p.x, p.z) || dist(p, g) < d + 1) continue;
      this.goal = null; this.go(p); this.dodging = 1.6; this.state = 'couverture'; this.timer = 2; if (!this.known) this.known = { x: g.x, z: g.z };
      return true;
    }
    return false;
  }
  // un coéquipier tombe à côté : on regarde d'où vient le tir et on cherche un abri
  mateDown(shooter: Vec) {
    if (this.state === 'mort' || this.sees) return;
    this.known = { x: shooter.x + Math.random() * 4 - 2, z: shooter.z + Math.random() * 4 - 2 }; this.goal = null; this.path = [];
    if (Math.random() < .3 + this.c.cover * .6) { this.state = 'couverture'; this.timer = 3; } else { this.state = 'alerte'; this.timer = 2; }
  }
  // abri à demi-hauteur d'où l'on peut tirer sur la cible sans rester à découvert
  private firingSpot(w: World, k: Vec, squad: Brain[]) {
    const near = w.covers.filter(p => dist(this, p) < 12 && dist(p, k) < 30 && dist(p, k) > 4 && !squad.some(o => o !== this && o.goal && dist(o.goal, p) < 2.5)).sort((a, b) => dist(this, a) - dist(this, b)).slice(0, 10);
    return near.find(p => w.los(p, k, 1.6) && !w.los(p, k, .9)) ?? near.find(p => w.los(p, k, 1.6)) ?? null;
  }
  // bond d'un couvert au suivant pour se rapprocher
  private bound(w: World, k: Vec, squad: Brain[]) {
    const d = dist(this, k); let best: Vec | null = null, score = 1e9;
    for (const p of w.covers) {
      const step = dist(this, p), left = dist(p, k);
      if (step > 12 || step < 2 || left > d - 3 || left < this.c.range * .5 || squad.some(o => o !== this && o.goal && dist(o.goal, p) < 2.5)) continue;
      const v = step + left + (this.memory?.dangerAt(p) ?? 0) * 8; if (v < score) best = p, score = v;
    }
    return best;
  }
  // contournement : viser un point sur le flanc de la cible
  private flank(w: World, k: Vec) {
    const r = Math.max(7, Math.min(16, this.c.range)), base = Math.atan2(this.x - k.x, this.z - k.z);
    for (const turn of [1.7, 1.25, .8]) {
      const a = base + this.side * turn, p = { x: k.x + Math.sin(a) * r, z: k.z + Math.cos(a) * r };
      if (w.free(p.x, p.z)) return p;
    }
    return null;
  }
  private hide(w: World, threat: Vec, squad: Brain[], away: boolean) {
    let best: Vec | null = null, score = 1e9; const perch = this.memory?.perch();
    for (const p of w.covers) {
      let d = dist(this, p); if (d > 16 || d >= score || (away && dist(p, threat) < dist(this, threat))) continue;
      if (squad.some(o => o !== this && o.goal && dist(o.goal, p) < 2.5) || w.los(p, threat, 1)) continue;
      // un abri visible depuis la position qui a déjà coûté des hommes est fortement pénalisé
      d += (this.memory?.dangerAt(p) ?? 0) * 4 + (perch && w.los(p, perch, 1.5) ? 14 : 0);
      if (d < score) best = p, score = d;
    }
    return best;
  }
  // renvoie les dégâts infligés au joueur (0 = tir manqué), ou null si aucun tir
  update(dt: number, player: Vec & { alive: boolean }, w: World, squad: Brain[], level: number): number | null {
    if (this.state === 'mort') return null;
    const L = LEVELS[Math.min(LEVELS.length - 1, level + this.bonus)], c = this.c, o = this.order; let shot: number | null = null;
    this.cool -= dt; this.plan -= dt; this.timer -= dt; this.dodging -= dt; this.sinceHit += dt; const M = this.memory;
    this.swapping = Math.max(0, this.swapping - dt); this.threw += dt;
    if (this.throwing > 0) { // le geste complet : armement, lâcher, accompagnement
      const before = this.throwing; this.throwing = Math.max(0, this.throwing - dt);
      if (before > THROW.release && this.throwing <= THROW.release) this.toss = this.aimAt;
    }
    if (this.healing) this.takeCover(); // on se soigne à l'écart, sans tirer
    // réserve limitée pour les alliés : à sec, ils passent à l'arme d'appoint
    if (this.reloading > 0 && (this.reloading -= dt) <= 0) {
      if (this.slot) this.ammoSide = SIDEARMS[this.weapon].mag;
      else { const got = Math.min(c.mag, this.spare); this.spare -= got; this.dry = got <= 0; this.ammo = got; }
    }
    if ((this.think -= dt) <= 0) {
      this.think = .15; const d = dist(this, player);
      let a = Math.atan2(player.x - this.x, player.z - this.z) - this.heading; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const fov = this.state === 'patrouille' ? M?.watchRear ? 1.9 : 1.05 : M?.watchRear ? 3.15 : 2.2, range = L.sight * (this.kind === 2 ? 1.3 : 1) * visibility.k;
      const view = player.alive && d < range && (a < fov || d < 4) && w.los(this, player, 1.5);
      this.aware = view ? Math.min(1, this.aware + .15 / (L.react * (d < 8 ? .4 : 1))) : Math.max(0, this.aware - .08);
      this.sees = view && this.aware >= 1;
      if (view && !this.sees && this.state === 'patrouille') { this.state = 'alerte'; this.timer = 3; this.known = { x: player.x, z: player.z }; }
      if (this.sees) {
        this.known = { x: player.x, z: player.z }; this.lost = 0;
        if (this.state !== 'couverture' && this.state !== 'repli') this.state = 'combat';
        for (const o of squad) if (o !== this && dist(o, this) < 22) o.hear(player); // alerte partagée
        // appel radio : un soldat qui garde le contact alerte toute la zone (l'abattre à temps l'en empêche)
        this.watched += .15;
        if (!this.called && this.watched > 2.5 && L.smart >= .8) { this.called = true; for (const o of squad) if (o !== this && dist(o, this) < 55) o.hear(player); }
        if (M) { M.seen(player, .15); M.coordinate(squad, player, L.smart); }
      }
      this.still = this.sees && this.aimAt && dist(player, this.aimAt) < .8 ? this.still + .15 : 0;
      if (this.sees && this.throwing <= 0) this.aimAt = { x: player.x, z: player.z };
      this.choose(this.known ? dist(this, this.known) : d);
      if (this.known) this.considerNade(this.known, squad, L.smart);
      // isolé après des pertes : on décroche
      if (M && L.smart >= .8 && this.state === 'combat' && M.time - this.fled > 10 && this.kind !== 1 && M.lossesNear(this) >= 2 && !squad.some(o => o !== this && o.state !== 'mort' && dist(o, this) < 12)) {
        this.fled = M.time; this.state = 'repli'; this.goal = null; this.timer = 3.5;
      }
    }
    if (!this.sees) this.lost += dt;
    const k = this.known;
    if (this.state === 'patrouille') {
      if (!this.goal || dist(this, this.goal) < 1.5 || (!this.path.length && this.plan > 0)) {
        const hot = !o && this.scout ? M?.hotspot() : null, at = hot ?? this.home, r = hot ? 5 : o ? o.r * .6 : this.kind === 3 ? 4 : 14;
        this.go({ x: at.x + (Math.random() - .5) * r * 2, z: at.z + (Math.random() - .5) * r * 2 }); if (!w.free(this.goal!.x, this.goal!.z)) this.goal = null;
      }
    } else if (this.state === 'alerte') { // les assaillants avancent même en alerte, les autres s'arrêtent pour guetter
      if (o?.type === 'attack') { if (dist(this, o) > o.r * .7) this.go(o); } else { this.goal = null; this.path = []; }
      // après des attaques dans le dos, on surveille aussi ses arrières
      if (M?.watchRear && k && (this.glance -= dt) <= 0) { this.glance = 2.2 + Math.random(); this.heading += Math.PI; this.known = null; }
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
        const tactic = !M || o?.type === 'hold' || L.smart < .8 ? null : this.role === 'contourne' ? this.flank(w, k) : this.role === 'couvre' ? this.firingSpot(w, k, squad) : d > c.range + 4 ? this.bound(w, k, squad) : null;
        if (tactic) { this.timer = 2 + Math.random() * 1.5; this.goal = null; this.go(tactic); }
        else {
        const to = (d - c.range) * L.smart, side = (Math.random() - .5) * 8, ux = (k.x - this.x) / (d || 1), uz = (k.z - this.z) / (d || 1);
        const p = { x: this.x + ux * to - uz * side, z: this.z + uz * to + ux * side };
        if (o?.type === 'attack' && dist(this, o) > o.r && (this.kind !== 1 || d > 14)) this.go(o); // avancer en tirant
        else if ((o?.type === 'hold' && dist(p, o) > o.r + 3) || (o?.type === 'attack' && dist(this, o) <= o.r && dist(p, o) > o.r)) this.go(o);
        else if (!o && this.kind === 3 && dist(p, this.home) > 9) this.go(this.home); else if (w.free(p.x, p.z) && !(M && M.dangerAt(p) > 1.5 && M.dangerAt(p) > M.dangerAt(this))) this.go(p);
        }
      }
    } else if ((this.state === 'couverture' || this.state === 'repli') && k) {
      if (!this.goal) this.go(this.hide(w, k, squad, this.state === 'repli') ?? { x: this.x * 2 - k.x, z: this.z * 2 - k.z });
      if (this.timer <= 0 && this.reloading <= 0) { this.state = this.lost < 3 ? 'combat' : 'recherche'; this.goal = null; this.timer = this.state === 'combat' ? 0 : 10; }
    }
    if (this.sees && player.alive && this.cool <= 0 && this.reloading <= 0 && this.swapping <= 0 && this.throwing <= 0 && this.state !== 'repli' && !this.healing) {
      const side = this.slot ? SIDEARMS[this.weapon] : null, g = side ?? { ...c, gap: .14, falloff: 0 };
      if ((side ? this.ammoSide : this.ammo) > 0) {
        if (side) this.ammoSide--; else this.ammo--;
        if (this.left <= 0) this.left = g.burst; this.left--;
        this.cool = this.left > 0 ? g.gap : g.pause * L.rate * (.7 + Math.random() * .6);
        const d = dist(this, player), chance = c.acc * (side?.acc ?? 1) * L.acc * Math.max(.15, 1 - d / 55);
        shot = Math.random() < chance ? g.dmg * (g.falloff ? Math.max(.3, 1 - d / g.falloff) : 1) : 0;
      }
      // chargeur vide : l'arme d'appoint si l'adversaire est proche, sinon on recharge à couvert
      if ((side ? this.ammoSide : this.ammo) <= 0) {
        if (!side && this.kind !== 1 && this.kind !== 2 && this.ammoSide > 0 && dist(this, player) < 18) this.draw(1);
        else { this.reloading = 2.2; this.state = 'couverture'; this.goal = null; this.timer = 2.2; }
      }
    }
    // déplacement
    this.speed = 0;
    if (this.goal && this.throwing <= 0) {
      if (this.plan <= 0) { this.plan = .8 + Math.random() * .4; this.path = findPath(w, this, this.goal, M?.dangerous && this.dodging <= 0 && L.smart >= .8 ? p => M.dangerAt(p) : undefined); }
      const n = this.path[0];
      if (n) {
        const d = dist(this, n), v = c.speed * (this.dodging > 0 ? 1.4 : 1) * (this.state === 'patrouille' && !(o?.type === 'attack' && dist(this, o) > o.r) ? .45 : 1), step = Math.min(d, v * dt);
        if (d < .15) this.path.shift();
        else { this.x += (n.x - this.x) / d * step; this.z += (n.z - this.z) / d * step; this.speed = v; if (!this.sees) this.heading = Math.atan2(n.x - this.x, n.z - this.z); }
      }
    }
    const gap = this.state === 'patrouille' ? 1.2 : M?.spacing ?? 1.2; // après des grenades, les soldats s'espacent davantage
    for (const o of squad) { const d = dist(this, o); if (o !== this && o.state !== 'mort' && d > 0 && d < gap) { const x = this.x + (this.x - o.x) / d * dt, z = this.z + (this.z - o.z) / d * dt; if (w.free(x, z)) this.x = x, this.z = z; } }
    if (this.sees || (this.state === 'alerte' && k)) this.heading = Math.atan2(k!.x - this.x, k!.z - this.z);
    return shot;
  }
}
