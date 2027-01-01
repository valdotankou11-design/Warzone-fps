import { labelY } from './enemy';
// Client en ligne : navigateur de rooms, salon, joueurs distants. Le serveur décide du reste.
import { syncClock } from './event';
import type { Mark } from './marks';
import type { Shared } from './tacmap';
import { getEmote } from './emotes';
import * as THREE from 'three';
import { scene } from './world';
import { Enemy } from './enemy';
import { NetworkManager, Interpolation, NET } from './net';
import { TEAM, MODES, ModeId } from './modes';
import { weapons } from './config';
import { audio } from './audio';
import { el, button, chip, avatar, toast, confirmBox, clock } from './kit';
import { matchBar } from './hudfx';
import type { Mate } from './squadui';
import { teamColor, Board, ScoreRow } from './scoreboard';
import { bank } from './bank';
import { packOutfit, unpackOutfit, Outfit } from './catalog';
import { career } from './career';
import { cleanTag, Tag } from './progression';
import { createNametag } from './nametag';

export type OnlineEnd = { winner: string; mode: ModeId; time: number; teamScore?: number[]; rows: ScoreRow[]; weaponKills: Record<string, number> };
export type Hooks = { start(): void; respawn(x: number, z: number): void; correct(x: number, y: number, z: number, fuel: number): void; health(hp: number, by: string): void; kit(n: number, left: number): void; gift(g: { kind: string; n: number; weapon: string; mine: boolean; other: string }): void; coop(stat: string): void; end(text: string, result?: OnlineEnd): void };

const ONLINE: ModeId[] = ['ffa', 'tdm', 'dom', 'ctf']; // la survie reste solo côté serveur
const MAP = 'Base frontalière'; // seule map jouable en ligne
const modeName = (m: string) => MODES[m as ModeId]?.name ?? m;
const STATUS: Record<string, [string, string]> = { WAITING: ['En attente', 'ok'], COUNTDOWN: ['Démarrage', 'wait'], PLAYING: ['En cours', 'bad'] };
const defaultName = () => { try { return localStorage.getItem('wz-pseudo') || JSON.parse(localStorage.getItem('eclipse-stats') ?? '{}').name || ''; } catch { return ''; } };

export class Online {
  active = false; private me = ''; private snap: any; private room: any = null; private remotes = new Map<string, { e: Enemy; net: Interpolation; flash: number; boom?: boolean; show?: { n: number; start: number }; bn?: number; fl?: boolean; push?: number; land?: number; vy?: number; py?: number }>();
  private marks = new THREE.Group(); private acc = 0; private seq = 0;
  private box = document.createElement('div');
  private ws: WebSocket | null = null; private connected = false; private error = ''; private list: any[] | null = null; private timer = 0; private tab: 'browse' | 'create' | 'join' = 'browse';
  private form = { name: defaultName(), room: '', mode: 'ffa', limit: '8', duration: '5', protect: false, password: '', hidden: false, tps: false, code: '', joinPw: '', search: '' };
  private hostPw = ''; private hostOpen = false;
  private tags = new Map<string, Tag>(); private labels = new Map<string, ReturnType<typeof createNametag>>(); private sentTag = '';
  private outfits = new Map<string, Outfit>(); private packs = new Map<string, string>();

  constructor(private net: NetworkManager, private pool: Enemy[], private hooks: Hooks) {
    bank.onChange(() => this.sendOutfit()); career.onChange(() => this.sendTag());
    scene.add(this.marks); this.box.id = 'online'; this.box.className = 'mp'; document.getElementById('modes')!.before(this.box);
    this.box.addEventListener('open', () => { if (!this.ws) this.connect(); });
    this.render();
  }
  get url(): string { return import.meta.env.VITE_SERVER_URL || `ws://${location.hostname}:8080`; }

  connect() {
    this.ws?.close(); this.error = ''; this.connected = false; this.list = null;
    let ws: WebSocket;
    try { ws = this.ws = new WebSocket(this.url); } catch { this.ws = null; this.error = 'Adresse refusée : une page https exige un serveur wss.'; return this.render(); }
    this.render();
    ws.onopen = () => {
      if (ws !== this.ws) return;
      this.connected = true;
      this.net.connect({ send: r => ws.readyState === 1 && ws.send(r), onData: null, close: () => ws.close() }, 'joueur');
      ws.onmessage = e => { this.net.receive(e.data); }; this.net.on = m => { syncClock(m.t); this.receive(m.type, m.data); };
      this.net.send('list', {}); this.render();
      clearInterval(this.timer); this.timer = window.setInterval(() => { if (!this.room) this.net.send('list', {}); }, 5000);
    };
    ws.onclose = () => {
      if (ws !== this.ws) return;
      const was = this.connected, inMatch = this.active;
      this.ws = null; this.connected = false; this.error = was ? 'Connexion au serveur interrompue.' : `Connexion échouée : serveur injoignable (${this.url}).`;
      this.quit(); this.render(); toast(this.error, 'bad');
      if (inMatch) this.hooks.end('Connexion interrompue.');
    };
  }

  // quitte la room (et la partie) sans fermer la connexion
  leave() { if (this.room || this.active) this.net.send('bye', { reason: 'quitte' }); this.quit(); this.render(); this.net.send('list', {}); }

  private quit() {
    this.active = false; this.room = null; this.marks.clear(); this.snap = null;
    this.clearRemotes(); this.sentTag = '';
    if (!this.ws) clearInterval(this.timer);
  }

  // ───── Écrans ─────
  private field(label: string, key: keyof Online['form'], type = 'text', extra: Partial<HTMLInputElement> = {}) {
    const l = el('label', type === 'checkbox' ? 'field check' : 'field'), i = el('input');
    Object.assign(i, { type, maxLength: 40, name: key }, extra);
    if (type === 'checkbox') { i.checked = this.form[key] as boolean; l.append(i, label); i.onchange = () => { (this.form as any)[key] = i.checked; if (key === 'protect') this.render(); }; }
    else { i.value = this.form[key] as string; l.append(label, i); i.oninput = () => { (this.form as any)[key] = i.value; if (key === 'name') try { localStorage.setItem('wz-pseudo', i.value); } catch { /* ignore */ } if (key === 'search') this.drawList(); }; }
    return l;
  }
  private select(label: string, key: keyof Online['form'], values: [string, string][]) {
    const l = el('label', 'field', label), s = el('select'); s.name = key;
    for (const [v, t] of values) s.add(new Option(t, v, false, v === this.form[key]));
    s.onchange = () => { (this.form as any)[key] = s.value; }; l.append(s); return l;
  }
  private fixed(label: string, value: string) { const l = el('label', 'field', label), s = el('select'); s.disabled = true; s.add(new Option(value)); l.append(s); return l; }
  private alert(text: string) { const a = el('p', 'alert', text); a.setAttribute('role', 'alert'); return a; }

  private render() {
    const focused = this.box.contains(document.activeElement) ? (document.activeElement as HTMLInputElement).name : '';
    this.box.replaceChildren();
    if (this.room) this.renderLobby(); else this.renderHome();
    if (focused) (this.box.querySelector(`[name="${focused}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  private renderHome() {
    const status = el('div', 'status');
    if (this.connected) status.append(chip('Connecté au serveur', 'ok', 'signal'));
    else if (this.ws) { const s = el('span'); s.append(el('i', 'spinner'), 'Connexion au serveur…'); status.append(s); }
    else status.append(chip('Hors ligne', 'bad', 'signal'), button('Se connecter', () => this.connect(), 'small primary', 'refresh'));
    this.box.append(status);
    if (this.error) this.box.append(this.alert(this.error));
    if (!this.connected) return;

    const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist');
    for (const [id, label] of [['browse', 'Navigateur des rooms'], ['create', 'Créer une room'], ['join', 'Rejoindre par code']] as const) {
      const b = el('button', '', label); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', `${this.tab === id}`);
      b.onclick = () => { this.tab = id; this.error = ''; this.render(); }; tabs.append(b);
    }
    const form = el('form', 'form'); form.noValidate = true;
    form.append(this.field('Pseudo', 'name', 'text', { maxLength: 20, placeholder: 'Votre pseudo' }));
    this.box.append(tabs, form);
    const submit = (label: string, act: () => void) => { const b = button(label, () => {}, 'primary wide'); b.type = 'submit'; b.onclick = null; form.append(b); form.onsubmit = e => { e.preventDefault(); act(); }; };

    if (this.tab === 'create') {
      form.append(this.field('Nom de la room', 'room', 'text', { maxLength: 30, placeholder: 'Partie' }),
        this.select('Mode de jeu', 'mode', ONLINE.map(m => [m, modeName(m)])), this.fixed('Map (seule map disponible en ligne)', MAP),
        this.select('Joueurs maximum', 'limit', [2, 3, 4, 5, 6, 7, 8].map(n => [`${n}`, `${n} joueurs`])), this.select('Durée', 'duration', [3, 5, 10, 15].map(n => [`${n}`, `${n} minutes`])),
        this.field('Protéger par mot de passe', 'protect', 'checkbox'), this.field('Room non listée (code uniquement)', 'hidden', 'checkbox'), this.field('Autoriser la vue à la troisième personne', 'tps', 'checkbox'));
      if (this.form.protect) form.append(this.field('Mot de passe', 'password', 'password'));
      submit('Créer la room', () => {
        if (!this.pseudo()) return;
        if (this.form.protect && !this.form.password.trim()) return toast('Saisissez un mot de passe ou décochez la protection.', 'bad');
        this.error = ''; this.net.send('create', { name: this.form.name, room: this.form.room, mode: this.form.mode, password: this.form.protect ? this.form.password : '', limit: +this.form.limit, duration: +this.form.duration * 60, pub: !this.form.hidden, tps: this.form.tps });
      });
    } else if (this.tab === 'join') {
      form.append(this.field('Code de la room', 'code', 'text', { maxLength: 10, placeholder: 'Ex. 3FA9C01B7D', autocapitalize: 'characters' }), this.field('Mot de passe (si la room est protégée)', 'joinPw', 'password'));
      submit('Rejoindre', () => { if (!this.pseudo()) return; if (!this.form.code.trim()) return toast('Saisissez le code de la room.', 'bad'); this.join(this.form.code.trim(), this.form.joinPw); });
    } else {
      form.append(this.field('Rechercher (nom, hôte, mode)', 'search', 'search'));
      form.onsubmit = e => e.preventDefault();
      const bar = el('div', 'row wide'); bar.append(button('Actualiser', () => { this.list = null; this.drawList(); this.net.send('list', {}); }, 'small', 'refresh')); form.append(bar);
      this.box.append(el('div', 'rooms')); this.drawList();
    }
  }
  private pseudo() { const ok = !!this.form.name.trim(); if (!ok) toast('Choisissez d’abord un pseudo.', 'bad'); return ok; }
  private join(code: string, password: string) { this.error = ''; this.net.send('join', { name: this.form.name, code, password }); }
  private drawList() {
    const rows = this.box.querySelector('.rooms'); if (!rows) return;
    const note = (t: string, spin = false) => { const d = el('div', 'empty'); if (spin) d.append(el('i', 'spinner')); d.append(t); rows.replaceChildren(d); };
    if (!this.list) return note('Chargement des rooms…', true);
    const q = this.form.search.toLowerCase(), list = this.list.filter(r => `${r.name} ${r.hostName} ${modeName(r.mode)}`.toLowerCase().includes(q));
    if (!list.length) return note(this.list.length ? 'Aucune room ne correspond à votre recherche.' : 'Aucune room disponible. Créez la première.');
    rows.replaceChildren(...list.map(r => {
      const row = el('div', 'room'), id = el('div'), info = el('div'), tags = el('div', 'facts-row'), full = r.count >= r.limit;
      id.append(el('b', '', r.name), el('small', '', `Hôte : ${r.hostName ?? '—'}`));
      info.append(el('small', '', `${modeName(r.mode)} · ${MAP}`));
      const [label, tone] = full && r.status === 'WAITING' ? ['Complète', 'bad'] : STATUS[r.status] ?? [r.status, ''];
      tags.append(chip(`${r.count}/${r.limit}`), chip(label, tone));
      if (r.password) tags.append(chip('Protégée', 'wait', 'lock'));
      if (r.locked) tags.append(chip('Verrouillée', 'bad', 'lock'));
      const go = button('Rejoindre', async () => {
        if (!this.pseudo()) return;
        if (!r.password) return this.join(r.code, '');
        const pw = await confirmBox('Room protégée', `Mot de passe de « ${r.name} »`, 'Rejoindre', true); if (pw !== false) this.join(r.code, pw);
      }, 'small primary');
      go.disabled = full || r.locked || r.status !== 'WAITING';
      row.append(id, info, tags, go); return row;
    }));
  }

  private renderLobby() {
    const r = this.room, host = r.host === this.me, teams = r.mode !== 'ffa', waiting = r.status === 'WAITING';
    const hasReady = r.members.some((p: any) => p.ready !== undefined);
    const head = el('div', 'lobby-head'), title = el('div'), code = el('div', 'row'), facts = el('div', 'facts-row');
    const [label, tone] = STATUS[r.status] ?? [r.status, ''];
    facts.append(chip(modeName(r.mode)), chip(MAP), chip(`${r.members.length}/${r.limit} joueurs`), chip(`${r.duration / 60} min`), chip(label, tone), chip(`Hôte : ${r.hostName ?? '—'}`, '', 'host'));
    facts.append(chip(r.tps ? '3e personne autorisée' : '1re personne imposée'));
    if (r.password) facts.append(chip('Protégée', 'wait', 'lock'));
    if (r.locked) facts.append(chip('Verrouillée', 'bad', 'lock'));
    title.append(el('h3', '', r.name), facts);
    code.append(el('small', 'hint', 'Code'), el('span', 'code', r.code), button('Copier', () => {
      if (!navigator.clipboard) return toast('Copie impossible : sélectionnez le code à la main.', 'bad');
      navigator.clipboard.writeText(r.code).then(() => toast('Code copié.', 'ok'), () => toast('Copie impossible : sélectionnez le code à la main.', 'bad'));
    }, 'small', 'copy'));
    head.append(title, code);

    const columns = el('div', 'teams');
    const card = (p: any) => {
      const c = el('div', `player${p.id === this.me ? ' me' : ''}`), who = el('div', 'who2'), tags = el('div', 'tags');
      c.append(avatar(p.name, teamColor(teams ? p.team : undefined)));
      who.append(el('b', '', p.id === this.me ? `${p.name} (vous)` : p.name), tags);
      if (p.id === r.host) tags.append(chip('Hôte', '', 'host'));
      else if (hasReady && waiting) tags.append(p.ready ? chip('Prêt', 'ok', 'check') : chip('Pas prêt', 'wait'));
      tags.append(chip(p.ping === undefined ? 'Connecté' : `${p.ping} ms`, p.ping > 200 ? 'wait' : '', 'signal'));
      c.append(who);
      if (waiting && teams && (host || p.id === this.me)) c.append(button('Équipe', () => this.net.send('team', { id: p.id, team: 1 - p.team }), 'small', 'sw'));
      if (host && p.id !== this.me) c.append(button('Expulser', async () => { if (await confirmBox('Expulser ce joueur ?', p.name, 'Expulser')) this.net.send('kick', { id: p.id }); }, 'small danger'));
      return c;
    };
    const column = (name: string, members: any[], color?: string) => {
      const col = el('section'), h = el('h4'); if (color) col.style.setProperty('--team', color);
      h.append(el('span', '', name), el('span', '', `${members.length}`)); col.append(h, ...members.map(card));
      if (!members.length) col.append(el('div', 'empty', 'Aucun joueur'));
      columns.append(col);
    };
    if (teams) TEAM.forEach((t, i) => column(`ÉQUIPE ${t.name}`, r.members.filter((p: any) => p.team === i), teamColor(i)));
    else column('PARTICIPANTS', r.members);

    const actions = el('div', 'lobby-actions'), msg = el('p', 'msg');
    const notReady = hasReady ? r.members.filter((p: any) => p.id !== r.host && !p.ready) : [];
    const blocked = r.members.length < 2 ? 'Il faut au moins deux joueurs : partagez le code.'
      : teams && new Set(r.members.map((p: any) => p.team)).size < 2 ? 'Il faut au moins un joueur dans chaque équipe.'
      : notReady.length ? `Pas encore prêt : ${notReady.map((p: any) => p.name).join(', ')}.` : '';
    msg.textContent = !waiting ? 'Partie en cours.' : blocked || (host ? 'Tout le monde est prêt.' : 'En attente du lancement par l’hôte…');
    if (!blocked && waiting) msg.classList.add('ok');
    actions.append(msg, button('Quitter la room', async () => { if (await confirmBox('Quitter la room ?', host ? 'Le rôle d’hôte passera à un autre joueur.' : 'Vous pourrez la rejoindre avec son code.', 'Quitter')) this.leave(); }, '', 'exit'));
    const mine = r.members.find((p: any) => p.id === this.me);
    if (waiting && !host && hasReady && mine) actions.append(button(mine.ready ? 'Annuler la préparation' : 'Prêt', () => this.net.send('ready', { on: !mine.ready }), mine.ready ? '' : 'primary', mine.ready ? 'close' : 'check'));
    if (waiting && host) { const go = button('Lancer la partie', () => this.net.send('start', {}), 'primary', 'play'); go.disabled = !!blocked; actions.append(go); }

    this.box.append(head);
    if (this.error) this.box.append(this.alert(this.error));
    this.box.append(columns);
    if (host && waiting) {
      const d = el('details', 'host'), row = el('div', 'row'), l = el('label', 'field', r.password ? 'Nouveau mot de passe (vide : retirer)' : 'Mot de passe'), i = el('input');
      d.open = this.hostOpen; d.ontoggle = () => this.hostOpen = d.open;
      Object.assign(i, { type: 'password', maxLength: 40, value: this.hostPw, name: 'hostpw' }); i.oninput = () => this.hostPw = i.value; l.append(i);
      row.append(button(r.locked ? 'Déverrouiller la room' : 'Verrouiller la room', () => this.net.send('set', { locked: !r.locked }), 'small', 'lock'), l,
        button('Appliquer', () => { if (!this.hostPw && !r.password) return toast('Saisissez un mot de passe.', 'bad'); this.net.send('set', { password: this.hostPw }); toast(this.hostPw ? 'Mot de passe enregistré.' : 'Protection retirée.', 'ok'); this.hostPw = ''; }, 'small'));
      d.append(el('summary', '', 'Options de l’hôte'), row); this.box.append(d);
    }
    this.box.append(actions);
  }

  // ───── Messages du serveur ─────
  private receive(type: string, d: any) {
    if (type === 'rooms') { this.list = d.list; this.drawList(); }
    else if (type === 'error') { this.error = d.text; toast(d.text, 'bad'); this.render(); if (!this.room) this.net.send('list', {}); }
    else if (type === 'bye') { const playing = this.active; this.quit(); this.error = d.reason; toast(d.reason, 'bad'); this.render(); this.net.send('list', {}); if (playing) this.hooks.end(d.reason); }
    else if (type === 'room') {
      const first = !this.room; this.me = d.you; this.room = d.room; this.error = '';
      for (const p of d.room.members) { const pack = String(p.outfit ?? ''); if (this.packs.get(p.id) !== pack) { this.packs.set(p.id, pack); this.outfits.set(p.id, unpackOutfit(p.outfit)); } this.tags.set(p.id, cleanTag(p.tag)); }
      if (first) { this.sendOutfit(); this.sendTag(); }
      // le serveur a remis la room en attente en plein match : plus assez de joueurs
      if (this.active && d.room.status === 'WAITING') { this.active = false; this.marks.clear(); this.clearRemotes(); this.hooks.end('Partie terminée : plus assez de joueurs.'); }
      if (first) toast(`Vous êtes dans la room ${d.room.name}.`, 'ok');
      this.render();
    }
    else if (type === 'respawn') { if (!this.active) { this.active = true; this.snap = null; this.hooks.start(); } this.hooks.respawn(d.x, d.z); }
    else if (type === 'gift' && this.active) this.hooks.gift({ kind: d.kind, n: d.n, weapon: d.weapon, mine: !!d.mine, other: d.mine ? d.to : d.from });
    else if (type === 'coop' && this.active) { if (['medGiven', 'ammoGiven', 'rescues', 'protects', 'covers'].includes(d.stat)) this.hooks.coop(d.stat); }
    else if (type === 'correct' && this.active) this.hooks.correct(d.x, d.y, d.z, d.fuel);
    else if (type === 'shot') { const r = this.remotes.get(d.from); if (r) { r.flash = .1; r.boom = true; } }
    else if (type === 'snap' && this.active) {
      this.snap = d; const t = Date.now(); this.seq++;
      for (const p of d.players) {
        if (p.id === this.me) { this.hooks.health(p.hp, 'Adversaire'); this.hooks.kit(p.med, p.heal); continue; }
        let r = this.remotes.get(p.id);
        if (!r) this.remotes.set(p.id, r = { e: this.pool.find(e => ![...this.remotes.values()].some(r => r.e === e))!, net: new Interpolation(), flash: 0 });
        r.net.push({ seq: this.seq, t, x: p.x, y: p.y, z: p.z, yaw: p.yaw });
      }
      for (const [id, r] of this.remotes) if (!d.players.some((p: any) => p.id === id)) { r.e.retire(); r.e.g.visible = false; this.remotes.delete(id); this.labels.get(id)?.dispose(); this.labels.delete(id); }
      this.marks.clear();
      const mark = (x: number, z: number, team: number, rad: number, h: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 20, 1, true), new THREE.MeshBasicMaterial({ color: TEAM[team]?.color ?? 0xbbbbbb, transparent: true, opacity: .3, side: THREE.DoubleSide })); m.position.set(x, h / 2, z); this.marks.add(m); };
      if (d.match.mode === 'dom') d.match.zones.forEach((z: any) => mark(z.x, z.z, z.owner, 5, 3));
      if (d.match.mode === 'ctf') d.match.flags.forEach((f: any) => mark(f.x, f.z, f.team, .6, 4));
      if (d.match.state === 'FINISHED') {
        const result: OnlineEnd = { winner: d.match.winner, mode: d.match.mode, time: d.match.time, teamScore: d.match.mode === 'ffa' ? undefined : d.match.teamScore, rows: this.rows(), weaponKills: d.players.find((p: any) => p.id === this.me)?.wk ?? {} };
        this.active = false; this.marks.clear(); this.clearRemotes(); this.hooks.end(d.match.winner, result);
      }
    }
  }
  private clearRemotes() { this.remotes.forEach(r => r.e.retire()); this.remotes.clear(); this.labels.forEach(l => l.dispose()); this.labels.clear(); }
  private sendTag() { if (!this.room) return; const tag = career.tag, k = JSON.stringify(tag); if (k !== this.sentTag) { this.sentTag = k; this.net.send('tag', { tag }); } }
  private sendOutfit() { if (this.room) this.net.send('outfit', { list: packOutfit(bank.wallet.outfit) }); }
  private rows(): ScoreRow[] {
    const ffa = this.snap?.match.mode === 'ffa';
    return (this.snap?.players ?? []).map((p: any) => ({ name: p.name, team: ffa ? undefined : p.team, kills: p.kills, deaths: p.deaths, assists: p.assists, score: p.score, ping: p.ping, me: p.id === this.me, down: !p.alive }));
  }
  board(): Board {
    const m = this.snap?.match;
    if (!m) return { title: 'Synchronisation des joueurs', subtitle: 'En attente des premières données du serveur…', rows: [] };
    return { title: modeName(m.mode), subtitle: `${MAP} · ${clock(Math.max(0, m.duration - m.time))} restantes`, rows: this.rows(), teamScore: m.mode === 'ffa' ? undefined : m.teamScore };
  }
  get mode() { return (this.snap?.match.mode ?? this.room?.mode ?? 'ffa') as ModeId; }
  get mapName() { return MAP; }
  get myName(): string { return this.room?.members.find((m: any) => m.id === this.me)?.name ?? ''; }
  get allowThird() { return !!this.room?.tps; }
  fire(yaw: number, pitch: number, max: number, weapon: string) { this.net.send('action', { name: 'fire', yaw, pitch, max, weapon }); }
  // émote d'un joueur distant : l'horloge locale part de l'avancement annoncé par le serveur
  // propulsion d'un autre joueur : impulsions annoncées par le serveur, vitesse verticale lue sur la trajectoire
  private flightOf(r: { e: { g: { position: { x: number; y: number; z: number } } }; bn?: number; fl?: boolean; push?: number; land?: number; vy?: number; py?: number }, p: any, dt: number) {
    if (!p) return;
    const y = r.e.g.position.y, vy = r.py === undefined ? 0 : (y - r.py) / Math.max(dt, .001); r.py = y; r.vy = (r.vy ?? 0) + (vy - (r.vy ?? 0)) * Math.min(1, dt * 12);
    if (r.bn !== undefined && p.bn !== r.bn) { r.push = 1; audio.thrust(!r.fl); }
    r.bn = p.bn; if (r.fl && !p.fl) r.land = .7; r.fl = !!p.fl;
    r.push = Math.max(0, (r.push ?? 0) - dt * 2.8); r.land = Math.max(0, (r.land ?? 0) - dt * 3.6);
    return { air: r.fl, vy: r.vy, push: r.push, land: r.land };
  }
  private emoteOf(r: { show?: { n: number; start: number } }, p: any) {
    if (!getEmote(p.em)) return void (r.show = undefined);
    const show = r.show?.n === p.en ? r.show! : (r.show = { n: p.en as number, start: Date.now() - p.et });
    return { id: p.em as string, t: (Date.now() - show.start) / 1000 };
  }
  // impulsion : la position du moment part d'abord, pour que le serveur juge au bon endroit
  boost(at: { x: number; y: number; z: number }, wx: number, wz: number) { if (!this.active || !this.last) return; this.net.send('state', { ...this.last, ...at }); this.net.send('action', { name: 'boost', wx, wz }); }
  private last?: Record<string, unknown>;
  // repère tactique : le serveur limite la cadence, le dernier état demandé part toujours
  private markWait = 0; private markAt = 0;
  sendMark(mark: Mark | null) {
    clearTimeout(this.markWait);
    const go = () => { if (!this.active) return; this.markAt = Date.now(); this.net.send('mark', mark ? { on: true, ...mark } : { on: false }); };
    const wait = 300 - (Date.now() - this.markAt); if (wait <= 0) go(); else this.markWait = window.setTimeout(go, wait);
  }
  tacMarks(): Shared[] { return this.active ? this.snap?.marks ?? [] : []; }
  emote(id: string) { if (this.active) this.net.send('action', { name: 'emote', id }); }
  med(on: boolean) { this.net.send('action', { name: on ? 'med' : 'medx' }); }
  give(to: string, kind: 'med' | 'ammo', n: number) { this.net.send('give', { to, kind, n }); }
  private get mine() { return this.snap?.players.find((p: any) => p.id === this.me); }
  get teamPlay() { return this.active && !!this.snap && this.snap.match.mode !== 'ffa'; }
  mates(x: number, z: number): Mate[] {
    if (!this.teamPlay) return [];
    const me = this.mine; if (!me) return [];
    return this.snap.players.filter((p: any) => p.id !== this.me && p.team === me.team).map((p: any) => ({
      id: p.id, name: p.name, tag: this.tags.get(p.id) ?? cleanTag(null), ai: false, alive: p.alive, hp: p.hp, max: 100, dist: Math.hypot(p.x - x, p.z - z),
      weapon: Math.max(0, weapons.findIndex(w => w.name === p.weapon)), meds: p.med, healing: p.heal > 0, ammoRatio: p.ratio, ammoSpace: p.space,
    }));
  }
  update(dt: number, s: { x: number; y: number; z: number; yaw: number; pitch: number; move: string; combat: string; weapon: string; spare: number[] }, eye: THREE.Vector3) {
    this.last = s; if ((this.acc += dt) >= 1 / NET.hz) { this.acc = 0; this.net.send('state', s); }
    const out = { x: 0, y: 0, z: 0, yaw: 0 };
    for (const [id, r] of this.remotes) {
      const p = this.snap.players.find((p: any) => p.id === id);
      r.e.wear(this.outfits.get(id) ?? null);
      if (p && r.boom) { r.boom = false; audio.shot(weapons.findIndex(w => w.name === p.weapon), Math.hypot(r.e.g.position.x - eye.x, r.e.g.position.z - eye.z)); }
      if (p && r.net.sample(Date.now(), out)) r.e.puppet(out, p.alive, p.crouch, TEAM[p.team]?.color ?? 0xff3b30, (r.flash -= dt) > 0, dt, weapons.findIndex(w => w.name === p.weapon), p.heal > 0, this.emoteOf(r, p), this.flightOf(r, p, dt));
      // grade, titre et pseudo au-dessus des autres joueurs
      let label = this.labels.get(id); if (!label) this.labels.set(id, label = createNametag(scene));
      if (p?.alive) { label.set(this.tags.get(id) ?? cleanTag(null), p.name); label.place(r.e.g.position.x, r.e.g.position.y + labelY(r.e.g, p.crouch), r.e.g.position.z, eye, 45, .75); } else label.hide();
    }
  }
  hud() {
    const m = this.snap?.match; if (!m) return;
    const items: [string, string][] = [[m.state === 'COUNTDOWN' ? 'Préparez-vous' : 'Temps', clock(Math.max(0, m.duration - m.time))]];
    if (m.mode === 'ffa') { const me = this.snap.players.find((p: any) => p.id === this.me), best = Math.max(0, ...this.snap.players.map((p: any) => p.kills)); items.push(['Vous', `${me?.kills ?? 0}`], ['En tête', `${best}`]); }
    else items.push(['Bleus', `${m.teamScore[0]}`], ['Rouges', `${m.teamScore[1]}`]);
    matchBar(items);
  }
  get frozen() { return this.snap?.match.state === 'COUNTDOWN'; }
}
