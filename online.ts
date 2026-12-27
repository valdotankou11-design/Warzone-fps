// Client en ligne : menus, salon, joueurs distants. Le serveur décide du reste.
import * as THREE from 'three';
import { scene } from './world';
import { Enemy } from './enemy';
import { NetworkManager, Interpolation, NET } from './net';
import { TEAM } from './modes';
import { weapons } from './config';
export type Hooks = { start(): void; respawn(x: number, z: number): void; health(hp: number, by: string): void; end(text: string, rows?: { name: string; kills: number; deaths: number; score: number }[]): void };
export class Online {
  active = false; private me = ''; private snap: any; private remotes = new Map<string, { e: Enemy; net: Interpolation; flash: number }>();
  private marks = new THREE.Group(); private acc = 0; private seq = 0;
  private box = document.createElement('div');
  constructor(private net: NetworkManager, private pool: Enemy[], private hooks: Hooks) {
    scene.add(this.marks); this.box.id = 'online'; document.getElementById('modes')!.before(this.box); this.home();
  }
  private el(tag: string, text = '', click?: () => void) { const e = document.createElement(tag); e.textContent = text; if (click) e.onclick = click; this.box.append(e); return e as any; }
  private field(label: string, type = 'text', value = '') { const i = this.el('input'); Object.assign(i, { placeholder: label, type, value, maxLength: 40 }); return i; }
  private note = '';
  home() {
    this.box.textContent = '';
    this.el('button', 'Multijoueur', () => this.open());
  }
  private open() {
    const url = import.meta.env.VITE_SERVER_URL || `ws://${location.hostname}:8080`;
    this.form('Connexion…');
    const say = (t: string) => { const p = this.box.querySelector('p'); if (p) p.textContent = `${t} (${url})`; };
    let ws: WebSocket;
    try { ws = new WebSocket(url); } catch { say('Adresse refusée : une page https exige un serveur wss'); return; }
    say('Connexion au serveur…');
    ws.onopen = () => { this.net.connect({ send: r => ws.readyState === 1 && ws.send(r), onData: null, close: () => ws.close() }, 'joueur'); ws.onmessage = e => { this.net.receive(e.data); }; this.net.on = m => this.receive(m.type, m.data); this.form(''); this.net.send('list', {}); };
    ws.onclose = () => { if (this.active) this.hooks.end('Connexion interrompue.'); this.quit(); this.home(); this.el('p', `Serveur injoignable ou connexion coupée (${url})`); };
  }
  private list: any[] = [];
  private form(note: string) {
    this.box.textContent = ''; this.el('p', note);
    const name = this.field('Pseudo'), room = this.field('Nom de la room'), pw = this.field('Mot de passe (facultatif)', 'password'), code = this.field('Code de la room');
    const mode = this.el('select'); for (const [v, t] of [['ffa', 'Chacun pour soi'], ['tdm', 'Équipes'], ['dom', 'Domination'], ['ctf', 'Drapeau']]) mode.add(new Option(t, v));
    const limit = this.field('Joueurs max (2-8)', 'number', '8'), min = this.field('Durée (min)', 'number', '5'), priv = this.field('', 'checkbox'); this.el('span', 'Room privée');
    this.el('button', 'Créer', () => this.net.send('create', { name: name.value, room: room.value, mode: mode.value, password: pw.value, limit: +limit.value, duration: +min.value * 60, pub: !priv.checked }));
    this.el('button', 'Rejoindre avec le code', () => this.net.send('join', { name: name.value, code: code.value, password: pw.value }));
    const search = this.field('Rechercher'), rows = this.el('div');
    const draw = () => {
      rows.textContent = '';
      for (const r of this.list.filter(r => (r.name + r.mode).toLowerCase().includes(search.value.toLowerCase()))) {
        const b = document.createElement('button'); b.textContent = `${r.password ? 'Protégée · ' : ''}${r.name} · ${r.hostName} · ${r.mode} · ${r.map} · ${r.count}/${r.limit} · ${r.status}${r.count >= r.limit ? ' · complète' : ''}`;
        b.onclick = () => this.net.send('join', { name: name.value, code: r.code, password: pw.value }); rows.append(b);
      }
    };
    search.oninput = draw; this.drawList = draw; this.el('button', 'Actualiser', () => this.net.send('list', {}));
    clearInterval(this.timer); this.timer = setInterval(() => this.net.send('list', {}), 5000);
  }
  private drawList = () => {}; private timer: any;
  private lobby(r: any) {
    clearInterval(this.timer); this.box.textContent = ''; const host = r.host === this.me;
    this.el('p', `${r.name} · code ${r.code} · ${r.mode} · ${r.map} · ${r.members.length}/${r.limit} · ${r.duration / 60} min ${this.note}`);
    this.el('button', 'Copier le code', () => navigator.clipboard?.writeText(r.code));
    for (const p of r.members) {
      this.el('p', `${p.id === r.host ? 'Hôte · ' : ''}${p.name}${r.mode === 'ffa' ? '' : ` · ${TEAM[p.team].name}`}`);
      if (r.mode !== 'ffa' && (host || p.id === this.me)) this.el('button', 'Changer d’équipe', () => this.net.send('team', { id: p.id, team: 1 - p.team }));
      if (host && p.id !== this.me) this.el('button', 'Expulser', () => this.net.send('kick', { id: p.id }));
    }
    if (host) {
      this.el('button', r.locked ? 'Déverrouiller' : 'Verrouiller', () => this.net.send('set', { locked: !r.locked }));
      const pw = this.field('Nouveau mot de passe', 'password'); this.el('button', r.password ? 'Changer ou retirer' : 'Protéger', () => this.net.send('set', { password: pw.value }));
      this.el('button', 'Lancer la partie', () => this.net.send('start', {}));
    }
    this.el('button', 'Quitter la room', () => { this.net.send('bye', { reason: 'quitte' }); this.quit(); this.form(''); });
  }
  private quit() {
    this.active = false; clearInterval(this.timer); this.marks.clear();
    this.remotes.forEach(r => r.e.retire()); this.remotes.clear();
  }
  private receive(type: string, d: any) {
    if (type === 'rooms') { this.list = d.list; this.drawList(); }
    else if (type === 'error') this.box.firstElementChild!.textContent = d.text;
    else if (type === 'room') { this.me = d.you; this.lobby(d.room); }
    else if (type === 'respawn') { if (!this.active) { this.active = true; this.hooks.start(); } this.hooks.respawn(d.x, d.z); }
    else if (type === 'shot') { const r = this.remotes.get(d.from); if (r) r.flash = .1; }
    else if (type === 'snap' && this.active) {
      this.snap = d; const t = Date.now(); this.seq++;
      for (const p of d.players) {
        if (p.id === this.me) { this.hooks.health(p.hp, 'Adversaire'); continue; }
        let r = this.remotes.get(p.id);
        if (!r) this.remotes.set(p.id, r = { e: this.pool.find(e => ![...this.remotes.values()].some(r => r.e === e))!, net: new Interpolation(), flash: 0 });
        r.net.push({ seq: this.seq, t, x: p.x, y: p.y, z: p.z, yaw: p.yaw });
      }
      for (const [id, r] of this.remotes) if (!d.players.some((p: any) => p.id === id)) { r.e.retire(); r.e.g.visible = false; this.remotes.delete(id); }
      this.marks.clear();
      const mark = (x: number, z: number, team: number, rad: number, h: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 20, 1, true), new THREE.MeshBasicMaterial({ color: TEAM[team]?.color ?? 0xbbbbbb, transparent: true, opacity: .3, side: THREE.DoubleSide })); m.position.set(x, h / 2, z); this.marks.add(m); };
      if (d.match.mode === 'dom') d.match.zones.forEach((z: any) => mark(z.x, z.z, z.owner, 5, 3));
      if (d.match.mode === 'ctf') d.match.flags.forEach((f: any) => mark(f.x, f.z, f.team, .6, 4));
      if (d.match.state === 'FINISHED') { const list = [...d.players].sort((a, b) => b.score - a.score).map(p => `${p.name} ${p.kills}/${p.deaths} ${p.score}`).join('\n'); this.active = false; this.marks.clear(); this.remotes.forEach(r => r.e.retire()); this.remotes.clear(); this.hooks.end(`${d.match.winner}\n${list}`, d.players.map((p: any) => ({ ...p, team: d.match.mode === 'ffa' ? undefined : p.team, me: p.id === this.me }))); }
    }
  }
  fire(yaw: number, pitch: number, max: number, weapon: string) { this.net.send('action', { name: 'fire', yaw, pitch, max, weapon }); }
  update(dt: number, s: { x: number; y: number; z: number; yaw: number; pitch: number; move: string; combat: string; weapon: string }) {
    if ((this.acc += dt) >= 1 / NET.hz) { this.acc = 0; this.net.send('state', s); }
    const out = { x: 0, y: 0, z: 0, yaw: 0 };
    for (const [id, r] of this.remotes) {
      const p = this.snap.players.find((p: any) => p.id === id);
      if (p && r.net.sample(Date.now(), out)) r.e.puppet(out, p.alive, p.crouch, TEAM[p.team]?.color ?? 0xff3b30, (r.flash -= dt) > 0, dt, weapons.findIndex(w => w.name === p.weapon));
    }
  }
  hud() {
    const m = this.snap?.match; if (!m) return;
    const left = Math.max(0, m.duration - m.time);
    document.getElementById('top')!.textContent = `${m.state === 'COUNTDOWN' ? 'Préparez-vous · ' : ''}${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · ${m.mode === 'ffa' ? this.snap.players.map((p: any) => `${p.name} ${p.kills}`).join(' | ') : `Bleus ${m.teamScore[0]} – ${m.teamScore[1]} Rouges`}`;
  }
  get frozen() { return this.snap?.match.state === 'COUNTDOWN'; }
}
