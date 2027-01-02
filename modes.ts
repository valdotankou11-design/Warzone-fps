// Règles de match, équipes, scores, objectifs : aucune dépendance au rendu (prêt pour le réseau)
export type Vec = { x: number; z: number };
export type ModeId = 'ffa' | 'tdm' | 'dom' | 'ctf' | 'surv';
export type MatchState = 'WAITING' | 'COUNTDOWN' | 'PLAYING' | 'PAUSED' | 'FINISHED';
export type Fighter = { id: string; name: string; team: number; x: number; z: number; alive: boolean; respawn: number; kills: number; deaths: number; score: number; assists: number };
export type Config = { mode: ModeId; duration: number; target: number; bots: number; difficulty: number; friendlyFire?: boolean; training?: boolean; safe?: boolean };
export type Flag = { team: number; home: Vec; x: number; z: number; carrier: string | null; idle: number };
export type Zone = Vec & { name: string; owner: number; side: number; gauge: number; contested: boolean };
export const BASES: Vec[] = [{ x: 0, z: 34 }, { x: 4, z: -36 }];
export const TEAM = [{ name: 'BLEUE', color: 0x2f8cff }, { name: 'ROUGE', color: 0xff3b30 }];
export const MODES = {
  ffa: { name: 'Chacun pour soi', teams: false, target: 15, duration: 300, bots: 7, text: 'Tous adversaires. 1 élimination = 1 point.' },
  tdm: { name: 'Combat en équipes', teams: true, target: 30, duration: 420, bots: 9, text: 'Bleus contre Rouges. Tir allié désactivé.' },
  dom: { name: 'Domination', teams: true, target: 150, duration: 480, bots: 9, text: 'Tenez les zones A, B, C pour marquer.' },
  ctf: { name: 'Capture du drapeau', teams: true, target: 3, duration: 480, bots: 9, text: 'Rapportez leur drapeau quand le vôtre est à la base.' },
  surv: { name: 'Survie', teams: true, target: 8, duration: 900, bots: 0, text: 'Tenez contre les vagues. Une seule vie.' },
} as const;
export const modeName = (c: { mode: ModeId; training?: boolean }) => c.training ? 'Entraînement' : MODES[c.mode].name;
export const modeText = (c: { mode: ModeId; training?: boolean }) => c.training ? 'Stand libre contre des cibles IA. Aucun gain, aucune statistique.' : MODES[c.mode].text;
// ce que chaque mode demande, en une ligne
export const OBJECTIVE: Record<ModeId, string> = { ffa: 'Premier à 15 éliminations', tdm: 'Équipe à 30 éliminations', dom: '150 points de zone', ctf: '3 drapeaux capturés', surv: 'Survivre à 8 vagues' };
const near = (a: Vec, b: Vec, r: number) => Math.hypot(a.x - b.x, a.z - b.z) < r;

export class Match {
  state: MatchState = 'WAITING'; countdown = 3; time = 0; teamScore = [0, 0]; fighters: Fighter[] = []; winner = '';
  zones: Zone[] = [['A', -18, -10], ['B', 0, 2], ['C', 23, -8]].map(([name, x, z]) => ({ name: name as string, x: x as number, z: z as number, owner: -1, side: -1, gauge: 0, contested: false }));
  flags: Flag[] = BASES.map((home, team) => ({ team, home, ...home, carrier: null, idle: 0 }));
  wave = 0; prep = 8; pending = 0; private points = 0;
  events: { t: number; type: string; a?: string; b?: string }[] = []; // à synchroniser plus tard
  constructor(public cfg: Config) {
    const teams = MODES[cfg.mode].teams, surv = cfg.mode === 'surv';
    // équipes équilibrées : effectif pair, joueur compris
    const n = surv ? 1 : teams ? Math.max(2, cfg.bots + 1 + ((cfg.bots + 1) % 2)) : Math.max(2, cfg.bots + 1);
    for (let i = 0; i < n; i++) this.add(i ? `bot${i}` : 'p1', i ? `Bot ${i}` : 'Vous', teams ? (surv ? 0 : i % 2) : i);
  }
  add(id: string, name: string, team: number) { const f = { id, name, team, x: 0, z: 0, alive: true, respawn: 0, kills: 0, deaths: 0, score: 0, assists: 0 }; this.fighters.push(f); return f; }
  private hurtBy = new Map<string, Map<string, number>>();
  hit(from: string, to: string) { let h = this.hurtBy.get(to); if (!h) this.hurtBy.set(to, h = new Map()); h.set(from, this.time); }
  // arrivée et départ d'un joueur humain en cours de partie
  join(id: string, name: string) {
    if (this.state === 'FINISHED' || this.get(id)) return null;
    const blue = this.fighters.filter(f => f.team === 0).length;
    const team = this.cfg.mode === 'surv' ? 0 : this.teams ? (blue * 2 <= this.fighters.length ? 0 : 1) : Math.max(...this.fighters.map(f => f.team)) + 1;
    const f = this.add(id, name, team); f.alive = false; return f;
  }
  leave(id: string) {
    if (id === 'p1') return;
    for (const f of this.flags) if (f.carrier === id) { f.carrier = null; f.idle = 0; }
    this.fighters = this.fighters.filter(f => f.id !== id); this.hurtBy.delete(id);
  }
  get(id: string | null) { return this.fighters.find(f => f.id === id); }
  get teams() { return MODES[this.cfg.mode].teams; }
  hostile(a: Fighter, b: Fighter) { return a !== b && (a.team !== b.team || !!this.cfg.friendlyFire); }
  get remaining() { return this.pending + this.fighters.filter(f => f.team === 1 && f.alive).length; }
  start() { this.state = 'COUNTDOWN'; this.countdown = 3; }
  pause(on: boolean) { if (on && (this.state === 'PLAYING' || this.state === 'COUNTDOWN')) this.state = 'PAUSED'; else if (!on && this.state === 'PAUSED') this.start(); }
  private log(type: string, a?: string, b?: string) { this.events.push({ t: this.time, type, a, b }); }
  kill(killer: Fighter | undefined, victim: Fighter) {
    if (!victim.alive || this.state !== 'PLAYING') return;
    victim.alive = false; victim.deaths++; victim.respawn = 4; this.log('kill', killer?.id, victim.id);
    for (const f of this.flags) if (f.carrier === victim.id) { f.carrier = null; f.idle = 0; }
    if (killer && killer !== victim && killer.team !== victim.team) {
      killer.kills++; killer.score += 100;
      if (this.cfg.mode === 'tdm') this.teamScore[killer.team]++;
    }
    for (const [id, t] of this.hurtBy.get(victim.id) ?? []) { const a = this.get(id); if (a && a !== killer && a.team !== victim.team && this.time - t < 10) { a.assists++; a.score += 50; } }
    this.hurtBy.delete(victim.id);
    this.check();
  }
  tick(dt: number) {
    if (this.state === 'COUNTDOWN') { if ((this.countdown -= dt) <= 0) this.state = 'PLAYING'; return; }
    if (this.state !== 'PLAYING') return;
    this.time += dt; const mode = this.cfg.mode;
    for (const f of this.fighters) if (!f.alive) f.respawn -= dt;
    if (mode === 'dom') this.domination(dt);
    if (mode === 'ctf') this.capture(dt);
    if (mode === 'surv' && !this.remaining) {
      if (this.prep <= 0) { if (this.wave >= this.cfg.target) return this.finish('VICTOIRE'); this.prep = 10; this.fighters[0].score += this.wave * 250; this.log('wave-cleared'); }
      if ((this.prep -= dt) <= 0) { this.wave++; this.pending = 2 + this.wave * 2; this.log('wave-started'); }
    }
    this.check();
  }
  private domination(dt: number) {
    for (const z of this.zones) {
      const n = [0, 1].map(t => this.fighters.filter(f => f.alive && f.team === t && near(f, z, 5)).length);
      z.contested = n[0] > 0 && n[1] > 0;
      const me = this.fighters[0]; if (me.alive && near(me, z, 5)) this.myZoneTime += dt;
      if (z.contested || !(n[0] + n[1])) continue;
      const t = n[0] ? 0 : 1, step = dt / 6 * Math.min(3, n[t]);
      if (z.side !== t && z.gauge > 0) { if ((z.gauge -= step) <= 0) { z.gauge = 0; z.owner = -1; } continue; }
      z.side = t; z.gauge = Math.min(1, z.gauge + step);
      if (z.gauge === 1 && z.owner !== t) { z.owner = t; this.log('zone-captured', z.name, String(t)); for (const f of this.fighters) if (f.alive && f.team === t && near(f, z, 5)) { f.score += 200; if (f === this.fighters[0]) this.myCaps++; } }
    }
    this.points += dt;
    while (this.points >= 2) { this.points -= 2; for (const z of this.zones) if (z.owner >= 0) this.teamScore[z.owner]++; }
  }
  private capture(dt: number) {
    for (const flag of this.flags) {
      const c = this.get(flag.carrier);
      if (c) {
        flag.x = c.x; flag.z = c.z; const own = this.flags[c.team];
        if (!own.carrier && near(own, own.home, .5) && near(c, own.home, 3)) { this.teamScore[c.team]++; c.score += 500; this.log('flag-captured', c.id); this.home(flag); }
        continue;
      }
      const dropped = !near(flag, flag.home, .5);
      for (const f of this.fighters) {
        if (!f.alive || !near(f, flag, 2)) continue;
        if (f.team !== flag.team) { flag.carrier = f.id; this.log('flag-taken', f.id); break; }
        if (dropped) { this.log('flag-returned', f.id); this.home(flag); break; }
      }
      if (dropped && !flag.carrier && (flag.idle += dt) > 20) this.home(flag);
    }
  }
  private home(f: Flag) { f.x = f.home.x; f.z = f.home.z; f.carrier = null; f.idle = 0; }
  // statistiques propres au mode, pour l'écran de fin ; le joueur est fighters[0]
  // objectifs réalisés par le joueur local (sert aux récompenses)
  myObjectives() {
    const me = this.fighters[0];
    if (this.cfg.mode === 'dom') return this.myCaps;
    if (this.cfg.mode === 'ctf') return this.events.filter(e => e.type === 'flag-captured' && e.a === me.id).length * 2;
    return this.cfg.mode === 'surv' ? this.events.filter(e => e.type === 'wave-cleared').length : 0;
  }
  summary(): [string, string][] {
    const me = this.fighters[0], n = (type: string, f: (e: { a?: string; b?: string }) => boolean) => String(this.events.filter(e => e.type === type && f(e)).length);
    const mine = (e: { a?: string }) => e.a === me.id, of = (t: number) => (e: { a?: string }) => this.get(e.a ?? null)?.team === t;
    if (this.cfg.mode === 'dom') return [
      ['Captures Bleus', n('zone-captured', e => e.b === '0')], ['Captures Rouges', n('zone-captured', e => e.b === '1')], ['Vos captures', String(this.myCaps)],
      ['Votre temps sur les zones', `${Math.round(this.myZoneTime)} s`],
      ...this.zones.map((z): [string, string] => [`Zone ${z.name} à la fin`, z.owner < 0 ? 'Neutre' : z.owner ? 'Rouges' : 'Bleus'])];
    if (this.cfg.mode === 'ctf') return [
      ['Drapeaux rapportés Bleus', n('flag-captured', of(0))], ['Drapeaux rapportés Rouges', n('flag-captured', of(1))],
      ['Vos prises de drapeau', n('flag-taken', mine)], ['Vos drapeaux rapportés', n('flag-captured', mine)], ['Vos récupérations', n('flag-returned', mine)]];
    if (this.cfg.mode === 'surv') return [['Vagues repoussées', n('wave-cleared', () => true)], ['Vague atteinte', `${this.wave} / ${this.cfg.target}`], ['Temps de survie', `${Math.round(this.time)} s`]];
    if (this.cfg.mode === 'tdm') return [['Score Bleus', String(this.teamScore[0])], ['Score Rouges', String(this.teamScore[1])], ['Votre part', `${me.kills} / ${this.teamScore[me.team]}`]];
    return [['Votre rang', `${this.ranking().indexOf(me) + 1} / ${this.fighters.length}`], ['Objectif', `${this.cfg.target} éliminations`]];
  }
  private myCaps = 0; private myZoneTime = 0;
  ranking() { return [...this.fighters].sort((a, b) => b.score - a.score || a.deaths - b.deaths); }
  private check() {
    const { mode, target, duration } = this.cfg, me = this.fighters[0];
    if (mode === 'surv') { if (!me.alive) this.finish('DÉFAITE'); else if (this.time >= duration) this.finish('TEMPS ÉCOULÉ'); return; }
    const scores = mode === 'ffa' ? this.ranking().map(f => [f.name, f.kills] as const).sort((a, b) => b[1] - a[1]) : this.teamScore.map((s, i) => [`Équipe ${TEAM[i].name}`, s] as const).sort((a, b) => b[1] - a[1]);
    if (scores[0][1] >= target || this.time >= duration) this.finish(scores[0][1] === scores[1]?.[1] ? 'ÉGALITÉ' : `${scores[0][0]} gagne`);
  }
  private finish(winner: string) { if (this.state !== 'FINISHED') { this.state = 'FINISHED'; this.winner = winner; } }
  // consigne d'IA selon le mode : où aller, attaquer ou tenir
  goal(f: Fighter): { type: 'attack' | 'hold'; x: number; z: number; r: number } | null {
    const i = this.fighters.indexOf(f), go = (p: Vec, r = 3, type: 'attack' | 'hold' = 'attack') => ({ type, x: p.x, z: p.z, r });
    if (this.cfg.mode === 'surv') return go(this.fighters[0], 6);
    if (this.cfg.mode === 'dom') { const lost = this.zones.filter(z => z.owner !== f.team); const z = lost.length ? lost[i % lost.length] : this.zones[i % 3]; return go(z, 4, z.owner === f.team ? 'hold' : 'attack'); }
    if (this.cfg.mode === 'ctf') {
      const own = this.flags[f.team], their = this.flags[1 - f.team];
      if (their.carrier === f.id) return go(own.home, 1);
      if (own.carrier || !near(own, own.home, .5)) return go(own, 1);
      if (i % 3 === 0) return go(own.home, 5, 'hold'); // défenseur
      return go(their, their.carrier ? 4 : 1); // attaquant ou escorte du porteur
    }
    // TDM : suivre un allié en soutien ; FFA : chasse libre
    const mate = this.teams && i % 3 === 0 ? this.fighters.find(o => o !== f && o.team === f.team && o.alive) : undefined;
    return mate ? go(mate, 5) : null;
  }
}
