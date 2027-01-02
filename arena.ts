// Liaison match ↔ soldats 3D, marqueurs, HUD et menu
import * as THREE from 'three';
import { scene } from './world';
import { Enemy, free } from './enemy';
import { modeCard } from './modecard';
import { Match, MODES, OBJECTIVE, modeName, TEAM, BASES, ModeId, Config, Fighter, Vec } from './modes';
import { applyDamage } from './damage';
import { chooseSpawn } from './respawn';
import { SPAWNS } from './config';
import { icon } from './icons';
import { maps, MAP_NAMES, mapOpen } from './maps';
import { settings, commit } from './settings';
import { el, chip, avatar, clock } from './kit';
import { matchBar } from './hudfx';
import { previews } from './scenery';
import { teamColor, Board } from './scoreboard';
import { weapons } from './config';
import { Medkits, giveKits, AmmoLedger, Threats, botShouldHeal, BOT_HEAL, MED, SHARE } from './squad';
import type { Mate } from './squadui';

const $ = (id: string) => document.getElementById(id)!;
const mat = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
// grade affiché des soldats alliés (identité de personnage, sans effet en jeu)
const BOT_RANKS = [1, 3, 2, 5, 1, 4, 2, 6, 3, 1, 5];
const color = (team: number) => TEAM[team]?.color ?? 0xbbbbbb;

// les IA n'ont que leur grade, jamais de titre d'exploit
const botTag = (i: number) => ({ rank: BOT_RANKS[i % BOT_RANKS.length], title: 'rank', tier: 0 });
export class Arena {
  match: Match | null = null; cfg: Config | null = null;
  private bots = new Map<string, Enemy>(); private marks = new THREE.Group();
  private zoneM: THREE.Mesh[] = []; private flagM: THREE.Mesh[] = [];
  private kits = new Map<string, Medkits>(); private ledger = new AmmoLedger(); private threats = new Threats();
  // trousse donnée par le joueur et utilisée par un allié
  onCoop = (_: Partial<Record<'medGiven' | 'rescues', number>>) => {};
  private board = Object.assign(document.body.appendChild(document.createElement('div')), { id: 'board' });
  constructor(private pool: Enemy[], private me: () => Vec & { alive: boolean }, private hurtMe: (d: number, from: Enemy) => void) { scene.add(this.marks); }

  load() {
    const m = this.match = new Match({ ...this.cfg! });
    this.bots.clear(); this.kits.clear(); this.ledger.reset(); this.threats.reset(); this.marks.clear(); this.pool.forEach(e => e.retire());
    m.fighters.slice(1).forEach((f, i) => this.bots.set(f.id, this.pool[i]));
    this.zoneM = m.cfg.mode !== 'dom' ? [] : m.zones.map(z => { const d = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 3, 24, 1, true), mat(0xbbbbbb, .25)); d.position.set(z.x, 1.5, z.z); this.marks.add(d); return d; });
    this.flagM = m.cfg.mode !== 'ctf' ? [] : m.flags.map(f => { const b = new THREE.Mesh(new THREE.BoxGeometry(1, .7, .1), mat(color(f.team))); this.marks.add(b); return b; });
    for (const f of m.fighters.slice(1)) if (m.cfg.mode !== 'surv') this.deploy(f);
    const s = this.spawnPoint(m.fighters[0]); Object.assign(m.fighters[0], s); m.start();
    return s;
  }
  stop() { this.match = null; this.marks.clear(); this.board.textContent = ''; }
  spawnPoint(f: Fighter): Vec {
    const m = this.match!, mode = m.cfg.mode;
    if (mode === 'surv') return f.team ? chooseSpawn(SPAWNS.slice(1), [this.me()], p => free(p.x, p.z), () => false) : SPAWNS[0];
    if (!m.teams) return chooseSpawn(SPAWNS, m.fighters.filter(o => o !== f && o.alive), p => free(p.x, p.z), () => false);
    const b = BASES[f.team]; return { x: b.x + Math.random() * 6 - 3, z: b.z + Math.random() * 2 - 1 };
  }
  private deploy(f: Fighter) {
    const e = this.bots.get(f.id)!, p = this.spawnPoint(f);
    e.deploy({ ...p, kind: e.type, order: this.match!.goal(f) ?? undefined, level: this.cfg!.mode === 'surv' ? Math.floor((this.match!.wave - 1) / 3) : 0 });
    e.paint(color(f.team)); f.alive = true;
    if (f.team === this.match!.fighters[0].team && this.match!.teams) { e.mind.spare = e.mind.c.mag * 3; const k = new Medkits(); k.reset(0); this.kits.set(f.id, k); } Object.assign(f, p);
    if (!this.match!.hostile(this.match!.fighters[0], f)) e.mind.memory = null; // un allié n'a rien à apprendre sur vous
  }
  hostile(e: Enemy) { const m = this.match!, f = this.fighterOf(e); return !!f && m.hostile(m.fighters[0], f); }
  tagOf(e: Enemy) { const i = this.match!.fighters.indexOf(this.fighterOf(e)!); return botTag(Math.max(0, i)); }
  nameOf(e: Enemy) { return this.fighterOf(e)?.name ?? e.name; }
  private fighterOf(e: Enemy) { for (const [id, b] of this.bots) if (b === e) return this.match!.get(id); }
  playerHit(e: Enemy, killed: boolean) {
    e.alertTo(this.me());
    const v = this.fighterOf(e), m = this.match!; if (v) m.hit('p1', v.id);
    const saved = killed && v ? this.threats.kill(v.id, 'p1', m.time, id => !!this.kits.get(id)?.healing) : { protect: false, cover: false };
    if (killed) m.kill(m.fighters[0], v!);
    return saved;
  }
  // ───── Escouade ─────
  get teamPlay() { return !!this.match?.teams && this.match.fighters.some((f, i) => i > 0 && f.team === this.match!.fighters[0].team); }
  mates(): Mate[] {
    const m = this.match; if (!m || !this.teamPlay) return [];
    const me = this.me();
    return m.fighters.flatMap((f, i) => {
      const e = this.bots.get(f.id); if (!i || !e || f.team !== m.fighters[0].team) return [];
      const k = this.kits.get(f.id), b = e.mind, weapon = b.loadout[0];
      return [{ id: f.id, name: f.name, tag: botTag(i), ai: true, alive: f.alive && !e.dead, hp: b.health.hp, max: b.health.max,
        dist: Math.hypot(e.x - me.x, e.z - me.z), weapon, meds: k?.n ?? 0, healing: !!k?.healing,
        ammoRatio: b.dry ? 0 : Math.min(1, b.spare / (b.c.mag * 3)), ammoSpace: Math.max(0, Math.floor((b.c.mag * 3 - b.spare) * weapons[weapon].mag / b.c.mag)) }];
    });
  }
  private near(id: string) { const mate = this.mates().find(o => o.id === id); return mate && mate.alive && this.me().alive && mate.dist <= SHARE.range ? mate : undefined; }
  giveKit(id: string, from: Medkits, n: number) { const k = this.kits.get(id); return this.near(id) && k ? giveKits(from, k, 'p1', id, n) : 0; }
  // rounds : cartouches données par le joueur ; renvoie le nombre accepté et si le don était utile
  giveAmmo(id: string, rounds: number) {
    const mate = this.near(id), b = this.bots.get(id)?.mind; if (!mate || !b) return { n: 0, useful: false };
    const n = Math.min(Math.floor(rounds), mate.ammoSpace); if (n <= 0) return { n: 0, useful: false };
    const useful = this.ledger.give('p1', id, mate.ammoRatio, this.match!.time);
    b.spare += n * b.c.mag / weapons[mate.weapon].mag;
    if (b.dry) { b.dry = false; const got = Math.min(b.c.mag, b.spare); b.ammo = got; b.spare -= got; }
    return { n, useful };
  }
  // grenade d'un soldat : seuls ses adversaires sont touchés
  blast(by: Enemy, at: THREE.Vector3, radius: number, damage: number) {
    const m = this.match; if (!m || m.state !== 'PLAYING') return;
    const from = this.fighterOf(by); if (!from) return;
    for (const f of m.fighters) {
      const e = this.bots.get(f.id); if (!e || !f.alive || e.dead || !m.hostile(from, f) || e.g.position.distanceTo(at) > radius) continue;
      m.hit(from.id, f.id);
      const r = applyDamage({ source: { name: from.name }, target: e, amount: damage, type: 'grenade', point: { x: at.x, y: at.y, z: at.z } });
      if (r?.killed) m.kill(from, f);
    }
  }
  hitsPlayer(by: Enemy) { const m = this.match; if (!m) return true; const from = this.fighterOf(by); return !!from && m.hostile(from, m.fighters[0]); }
  playerDied(by: string) { const m = this.match!; m.kill(m.fighters.find(f => f.name === by), m.fighters[0]); }

  update(dt: number, shot: (by: Enemy) => void) {
    const m = this.match!, me = m.fighters[0], pos = this.me();
    me.x = pos.x; me.z = pos.z;
    if (pos.alive) me.alive = true;
    m.tick(dt);
    if (m.state !== 'PLAYING') return;
    if (m.cfg.mode === 'surv' && m.pending && m.remaining - m.pending < 8) {
      let f = m.fighters.find(o => o.team === 1 && !o.alive && o.respawn <= 0);
      if (!f && m.fighters.length < 9) { f = m.add(`e${m.fighters.length}`, `Ennemi ${m.fighters.length}`, 1); this.bots.set(f.id, this.pool[m.fighters.length - 2]); }
      if (f) { m.pending--; this.deploy(f); }
    }
    for (const f of m.fighters.slice(1)) {
      const e = this.bots.get(f.id); if (!e) continue; // joueur humain : pas d'IA
      const kit = this.kits.get(f.id);
      if (kit && (!f.alive || e.dead)) kit.cancel();
      else if (kit) {
        // l'allié blessé se met à l'abri puis se soigne ; une fois commencé, le soin va au bout
        const b = e.mind, hurt = kit.n > 0 && !kit.healing && e.health.ratio < BOT_HEAL.below;
        b.waited = hurt ? b.waited + dt : 0;
        if (hurt) { if (botShouldHeal(e.health.ratio, b.sees, b.sinceHit, b.waited)) kit.start(e.health.hp, e.health.max); else b.takeCover(); }
        b.healing = kit.healing;
        const used = kit.tick(dt);
        if (used) { e.health.heal(MED.heal); if (used.from === 'p1') this.onCoop({ medGiven: 1, rescues: used.rescue ? 1 : 0 }); }
      }
      if (!f.alive) { if (f.respawn <= 0 && m.cfg.mode !== 'surv') this.deploy(f); else e.update(dt, new THREE.Vector3(), false, () => {}); continue; }
      // cible : l'adversaire visible le plus proche
      let t: Fighter | undefined, best = 1e9;
      for (const o of m.fighters) { const d = Math.hypot(o.x - f.x, o.z - f.z) + (e.sees(o) ? 0 : 100); if (o.alive && m.hostile(f, o) && d < best) { best = d; t = o; } }
      let goal = m.goal(f); const cur = e.mind.order;
      // sans objectif de zone et sans contact, on part à la recherche de l'adversaire le plus proche
      if (!goal && (m.cfg.mode === 'tdm' || m.cfg.mode === 'ffa')) {
        e.mind.idle = e.mind.state === 'patrouille' ? e.mind.idle + dt : 0;
        if (cur?.type === 'attack') { if (e.mind.state !== 'patrouille' || Math.hypot(cur.x - f.x, cur.z - f.z) > cur.r) goal = cur; else e.mind.idle = 0; }
        else if (e.mind.idle > 7 && t) goal = { type: 'attack', x: t.x + Math.random() * 8 - 4, z: t.z + Math.random() * 8 - 4, r: 6 };
      }
      if (!goal) { if (cur) e.mind.setOrder(null); } else if (!cur || cur.type !== goal.type || Math.hypot(cur.x - goal.x, cur.z - goal.z) > 3) e.order(goal);
      const mates = m.fighters.filter(o => o.team === f.team && o !== me).map(o => this.bots.get(o.id)?.mind).filter(b => !!b);
      e.update(dt, new THREE.Vector3(t?.x ?? 0, 1.78, t?.z ?? 0), !!t, d => {
        shot(e); if (!d || !t) return;
        m.hit(f.id, t.id);
        if (t === me) return this.hurtMe(d, e);
        if (t.team === me.team) this.threats.hit(f.id, t.id, m.time);
        const victim = this.bots.get(t.id); if (!victim) return; // validé plus tard par le serveur
        const r = applyDamage({ source: { name: f.name }, target: victim, amount: d, type: 'bullet', point: { x: f.x, y: 1.3, z: f.z } });
        if (r?.killed) m.kill(f, t);
      }, mates);
      f.x = e.x; f.z = e.z;
    }
    this.zoneM.forEach((d, i) => { const z = m.zones[i]; (d.material as THREE.MeshBasicMaterial).color.setHex(z.contested ? 0xffc414 : color(z.owner)); });
    this.flagM.forEach((b, i) => b.position.set(m.flags[i].x, 2.8, m.flags[i].z));
  }
  hud() {
    const m = this.match!, mode = m.cfg.mode, me = m.fighters[0];
    const items: [string, string][] = [['Temps', clock(Math.max(0, m.cfg.duration - m.time))]];
    if (m.state === 'COUNTDOWN') items.push(['Départ', `${Math.ceil(m.countdown)}`]);
    else if (mode === 'surv') items.push(['Vague', `${m.wave}/${m.cfg.target}`], m.wave && m.remaining ? ['Ennemis', `${m.remaining}`] : ['Préparation', `${Math.ceil(m.prep)} s`], ['Points', `${me.score}`]);
    else if (m.teams) items.push(['Bleus', `${m.teamScore[0]}`], ['Rouges', `${m.teamScore[1]}`], ['But', `${m.cfg.target}`]);
    else items.push(['Vous', `${me.kills}/${m.cfg.target}`]);
    if (mode === 'dom') for (const z of m.zones) items.push([`Zone ${z.name}`, z.contested ? 'Contestée' : z.owner < 0 ? `${Math.round(z.gauge * 100)} %` : TEAM[z.owner].name]);
    if (mode === 'ctf') for (const f of m.flags) items.push([`Drapeau ${TEAM[f.team].name}`, f.carrier ? 'Porté' : f.x === f.home.x && f.z === f.home.z ? 'Base' : 'Au sol']);
    matchBar(items);
    this.board.textContent = m.ranking().slice(0, 5).map(f => this.row(f)).join('\n');
  }
  private row(f: Fighter) { return `${f.name}${this.match!.teams ? ` [${TEAM[f.team].name}]` : ''}  ${f.kills}/${f.deaths}/${f.assists}  ${f.score}`; }
  scores(): Board {
    const m = this.match!, mode = m.cfg.mode, notes: string[] = [];
    if (mode === 'dom') notes.push(m.zones.map(z => `Zone ${z.name} : ${z.contested ? 'contestée' : z.owner < 0 ? 'neutre' : TEAM[z.owner].name}`).join(' · '));
    if (mode === 'ctf') notes.push(m.flags.map(f => `Drapeau ${TEAM[f.team].name} : ${f.carrier ? 'porté par ' + m.get(f.carrier)!.name : f.x === f.home.x && f.z === f.home.z ? 'à la base' : 'au sol'}`).join(' · '));
    return {
      title: modeName(m.cfg),
      subtitle: mode === 'surv' ? `${MAP_NAMES[maps.current]} · vague ${m.wave}/${m.cfg.target}` : `${MAP_NAMES[maps.current]} · ${clock(Math.max(0, m.cfg.duration - m.time))} restantes · objectif ${m.cfg.target}`,
      teamScore: m.teams && mode !== 'surv' ? [...m.teamScore] : undefined, notes,
      rows: m.fighters.map((f, i) => ({ name: f.name, team: m.teams ? f.team : undefined, kills: f.kills, deaths: f.deaths, assists: f.assists, score: f.score, me: !i, ai: !!i, down: !f.alive })),
    };
  }

  prepare = () => {}; // rouvre la préparation du dernier mode (« retour au lobby »)
  menu(box: HTMLElement, chosen: () => void) {
    const sel = (label: string, values: [number, string][], v: number, set: (n: number) => void) => {
      const l = document.createElement('label'), s = document.createElement('select'); l.append(label + ' ', s);
      for (const [n, text] of values) s.add(new Option(text, String(n), false, n === v));
      s.onchange = () => set(+s.value); return l;
    };
    const draw = () => {
      box.textContent = '';
      for (const id of Object.keys(MODES) as ModeId[]) {
        const d = MODES[id], b = document.createElement('button');
        b.className = this.cfg?.mode === id && !this.cfg.training ? 'sel' : ''; b.dataset.id = id;
        modeCard(b, d.name, d.text, OBJECTIVE[id], id === 'surv' ? 'Solo' : `${d.bots + 1} combattants`, `${d.duration / 60} min max`, 'Préparer');
        b.onclick = () => { this.cfg = { mode: id, duration: d.duration, target: d.target, bots: d.bots, difficulty: Math.round(settings.diff) }; this.match = null; chosen(); sheet(); };
        b.querySelector('.pic')!.innerHTML = `<span class="mode-ic">${icon(id)}</span>`;
        box.append(b);
      }
    };
    // préparation du mode choisi : réglages, map et composition réelle des équipes
    const sheet = () => {
      const c = this.cfg!, d = MODES[c.mode], opts = (l: number[], unit = ''): [number, string][] => l.map(n => [n, n + unit]);
      const veil = el('div'), card = el('section'), cols = el('div', 'cols'), left = el('div', 'left'), roster = el('div', 'roster'), shot = el('img', 'shot'), fields = el('div'), actions = el('footer'), back = el('button', '', 'Retour'), go = el('button', '', 'Lancer la partie');
      document.getElementById('modecfg')?.remove(); veil.id = 'modecfg';
      const picture = () => { const src = previews[maps.choice]; shot.hidden = !src; if (src) { shot.src = src; shot.alt = `Vue aérienne : ${MAP_NAMES[maps.choice]}`; } };
      // les combattants affichés sont ceux que le match créera : vous et des bots, rien d'autre
      const compose = () => {
        const m = new Match({ ...c }), teams = el('div', 'teams');
        const player = (f: Fighter, i: number) => {
          const p = el('div', `player${i ? '' : ' me'}`), who = el('div', 'who2'), tags = el('div', 'tags');
          tags.append(i ? chip('IA') : chip('Hôte', '', 'host'));
          who.append(el('b', '', f.name), tags); p.append(avatar(f.name, teamColor(d.teams ? f.team : undefined)), who); return p;
        };
        const column = (title: string, team?: number) => {
          const col = el('section'), h = el('h4'), list = m.fighters.map((f, i) => [f, i] as const).filter(([f]) => team === undefined || f.team === team);
          if (team !== undefined) col.style.setProperty('--team', teamColor(team));
          h.append(el('span', '', title), el('span', '', `${list.length}`)); col.append(h, ...list.map(([f, i]) => player(f, i))); teams.append(col);
        };
        if (c.mode === 'surv') { column('VOTRE ESCOUADE', 0); teams.append(el('p', '', 'Les ennemis IA arrivent par vagues.')); }
        else if (d.teams) TEAM.forEach((t, i) => column(`ÉQUIPE ${t.name}`, i));
        else column('PARTICIPANTS');
        roster.replaceChildren(teams);
      };
      fields.append(
        sel('Map', [[-1, 'Au hasard'], ...MAP_NAMES.flatMap((n, i): [number, string][] => mapOpen(i) ? [[i, n]] : [])], mapOpen(maps.choice) ? maps.choice : -1, n => { maps.choice = n; picture(); }),
        sel('Durée', [[d.duration / 2, `${d.duration / 120} min`], [d.duration, `${d.duration / 60} min`], [d.duration * 2, `${d.duration / 30} min`]], c.duration, n => c.duration = n),
        sel(c.mode === 'surv' ? 'Vagues' : 'Score cible', opts([Math.ceil(d.target / 2), d.target, d.target * 2]), c.target, n => c.target = n),
        sel('Difficulté', [[1, 'Facile'], [2, 'Normale'], [3, 'Difficile']], c.difficulty, n => { c.difficulty = n; commit('diff', n); }));
      if (c.mode !== 'surv') fields.append(sel(d.teams ? 'Bots (2 équipes égales)' : 'Bots', opts(d.teams ? [3, 5, 9, 11] : [3, 5, 7, 11]), c.bots, n => { c.bots = n; compose(); }));
      back.type = go.type = 'button'; back.dataset.back = '';
      back.onclick = () => { veil.remove(); this.cfg = null; chosen(); };
      go.onclick = () => { veil.remove(); document.getElementById('play')!.click(); };
      left.append(shot, fields); cols.append(left, roster); picture(); compose();
      actions.append(back, go); card.append(el('h2', '', `${d.name} · préparation`), el('p', '', `${d.text} Partie solo contre des bots.`), cols, actions); veil.append(card); document.body.append(veil);
    };
    this.prepare = () => { if (this.cfg && !this.cfg.training) sheet(); };
    draw();
  }
}
