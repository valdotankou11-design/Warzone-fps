// Préparation multijoueur : joueurs, protocole, interpolation, connexion, salon. Sans rendu ni serveur.
import type { Match, Fighter } from './modes';
export const NET = { version: 1, hz: 15, delay: 100, lost: 5000, timeout: 15000, idle: 60000, maxBytes: 8192, maxSpeed: 12 };

export class PlayerEntity {
  team = 0; x = 0; y = 0; z = 0; yaw = 0; pitch = 0; hp = 100; armor = 0; weapon = ''; ammo = 0; reserve = 0;
  move: 'idle' | 'walk' | 'sprint' | 'crouch' | 'jump' = 'idle'; combat: 'idle' | 'aiming' | 'firing' | 'reloading' = 'idle';
  alive = true; kills = 0; deaths = 0; assists = 0; score = 0;
  readonly kind: 'local' | 'remote' | 'ai' = 'ai';
  constructor(public readonly id: string, public name: string) {}
}
export class LocalPlayer extends PlayerEntity { readonly kind = 'local'; }
export class AIPlayer extends PlayerEntity { readonly kind = 'ai'; }
export class RemotePlayer extends PlayerEntity { readonly kind = 'remote'; net = new Interpolation(); }
export class PlayerManager {
  private map = new Map<string, PlayerEntity>();
  get all() { return [...this.map.values()]; }
  get(id: string) { return this.map.get(id); }
  add(p: PlayerEntity) {
    if (this.map.has(p.id) || (p.kind === 'local' && this.all.some(o => o.kind === 'local'))) return false;
    this.map.set(p.id, p); return true;
  }
  remove(id: string) { return this.map.delete(id); }
  // reflète le match local ; les joueurs distants sont conservés
  syncMatch(m: Match | null) {
    for (const p of this.map.values()) if (p.kind === 'ai' && !m?.get(p.id)) this.map.delete(p.id);
    for (const f of m?.fighters ?? []) {
      if (!this.map.has(f.id)) this.add(new AIPlayer(f.id, f.name));
      const p = this.map.get(f.id)!;
      if (p.kind === 'ai') { p.x = f.x; p.z = f.z; p.alive = f.alive; }
      p.team = f.team; p.kills = f.kills; p.deaths = f.deaths; p.assists = f.assists; p.score = f.score;
    }
  }
}

// ---- Protocole ----
const S = 'string', N = 'number', B = 'boolean', O = 'object';
const SCHEMA = {
  hello: { name: S }, welcome: { playerId: S }, bye: { reason: S }, spawn: { id: S, name: S, team: N }, despawn: { id: S },
  state: { x: N, y: N, z: N, yaw: N, pitch: N, move: S, combat: S, weapon: S },
  create: { name: S, room: S, mode: S }, join: { name: S, code: S }, list: {}, rooms: { list: O }, room: { room: O, you: S }, set: {}, kick: { id: S }, start: {}, ready: { on: B }, outfit: { list: O }, tag: { tag: O }, snap: { players: O, match: O }, respawn: { x: N, z: N }, shot: { from: S },
  correct: { x: N, y: N, z: N, fuel: N }, // le serveur refuse une position : le client s'y replace
  mark: { on: B }, // repère tactique (position et catégorie), partagé avec l'équipe seulement
  action: { name: S }, // intention : fire, reload, jump, switch, respawn, interact, med, medx
  give: { to: S, kind: S, n: N }, gift: { from: S, to: S, kind: S, n: N, weapon: S }, coop: { stat: S },
  health: { id: S, hp: N, armor: N, alive: B }, damage: { from: S, to: S, amount: N }, kill: { killer: S, victim: S }, team: { id: S, team: N },
  match: { state: S, mode: S, time: N, teamScore: O, winner: S }, objectives: { zones: O, flags: O }, error: { code: S, text: S },
} as const;
export type MessageType = keyof typeof SCHEMA;
export type NetworkMessage = { v: number; type: MessageType; seq: number; t: number; from: string; data: Record<string, any> };
export const NetworkSerializer = {
  encode: (m: NetworkMessage) => JSON.stringify(m),
  decode(raw: string): NetworkMessage | null {
    if (typeof raw !== 'string' || raw.length > NET.maxBytes) return null;
    try {
      const m = JSON.parse(raw);
      if (m?.v !== NET.version || !Object.hasOwn(SCHEMA, m.type) || !Number.isInteger(m.seq) || !Number.isFinite(m.t) || typeof m.from !== S || !m.data) return null;
      for (const [k, type] of Object.entries(SCHEMA[m.type as MessageType])) {
        const v = m.data[k];
        if (typeof v !== type || (type === N && !Number.isFinite(v)) || (type === S && v.length > 64) || (type === O && v === null)) return null;
      }
      return m;
    } catch { return null; }
  },
};
// Filtre du futur serveur : un client n'envoie que des intentions, jamais de dégâts ni de scores
export function acceptFromClient(m: NetworkMessage, sender: string, last?: { x: number; z: number; t: number }) {
  if (m.from !== sender || !['hello', 'bye', 'state', 'action'].includes(m.type)) return false;
  if (m.type === 'state' && last) return m.t > last.t && Math.hypot(m.data.x - last.x, m.data.z - last.z) <= NET.maxSpeed * (m.t - last.t) / 1000 + .5;
  return true;
}

// ---- Interpolation des joueurs distants ----
export type Sample = { seq: number; t: number; x: number; y: number; z: number; yaw: number };
export class Interpolation {
  private buf: Sample[] = [];
  push(s: Sample) { // paquets en retard ou en double ignorés
    if (s.seq <= (this.buf.at(-1)?.seq ?? -1)) return false;
    this.buf.push(s); if (this.buf.length > 32) this.buf.shift(); return true;
  }
  sample(now: number, out: { x: number; y: number; z: number; yaw: number }) {
    const b = this.buf; if (!b.length) return false;
    const t = now - NET.delay; while (b.length > 2 && b[1].t <= t) b.shift();
    const a = b[0], c = b[1] ?? a;
    let k = c.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (c.t - a.t))) : 1; // perte : on reste sur la dernière position
    if (Math.hypot(c.x - a.x, c.z - a.z) > 8) k = 1; // réapparition : pas de glissade
    out.x = a.x + (c.x - a.x) * k; out.y = a.y + (c.y - a.y) * k; out.z = a.z + (c.z - a.z) * k;
    out.yaw = a.yaw + Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw)) * k;
    return true;
  }
}

// ---- Connexion et transport ----
export type ConnectionState = 'offline' | 'connecting' | 'online' | 'reconnecting' | 'timeout' | 'closed';
export class ConnectionManager {
  state: ConnectionState = 'offline'; private seen = 0; private input = 0;
  connect(now: number) { this.state = 'connecting'; this.seen = this.input = now; }
  received(now: number) { if (this.state !== 'offline' && this.state !== 'closed' && this.state !== 'timeout') { this.state = 'online'; this.seen = now; } }
  activity(now: number) { this.input = now; }
  idle(now: number) { return this.state === 'online' && now - this.input > NET.idle; }
  close() { this.state = 'closed'; }
  tick(now: number) {
    if (!['connecting', 'online', 'reconnecting'].includes(this.state)) return;
    if (now - this.seen > NET.timeout) this.state = 'timeout'; else if (this.state === 'online' && now - this.seen > NET.lost) this.state = 'reconnecting';
  }
}
export type Transport = { send(raw: string): void; onData: ((raw: string) => void) | null; close(): void }; // WebSocket à brancher ici
export class NetworkManager { // côté client
  sent = 0; received = 0; rejected = 0; connection = new ConnectionManager(); private seq = 0; private lastSeq = new Map<string, number>();
  private transport: Transport | null = null; id = '';
  on: ((m: NetworkMessage) => void) | null = null;
  constructor(public players: PlayerManager, private clock = () => Date.now()) {}
  connect(t: Transport, name: string) { this.transport = t; t.onData = raw => this.receive(raw); this.connection.connect(this.clock()); this.send('hello', { name }); }
  disconnect() { this.send('bye', { reason: 'volontaire' }); this.transport?.close(); this.transport = null; this.connection.close(); }
  send(type: MessageType, data: Record<string, any>) {
    if (!this.transport) return;
    this.transport.send(NetworkSerializer.encode({ v: NET.version, type, seq: ++this.seq, t: this.clock(), from: this.id, data })); this.sent++;
  }
  // suppose que les messages reçus viennent du serveur
  receive(raw: string) {
    const m = NetworkSerializer.decode(raw); if (!m) { this.rejected++; return; }
    this.received++; this.connection.received(this.clock());
    const d = m.data;
    this.on?.(m);
    if (m.type === 'welcome') this.id = d.playerId;
    else if (m.type === 'spawn' && d.id !== this.id) { const p = new RemotePlayer(d.id, d.name); p.team = d.team; this.players.add(p); }
    else if (m.type === 'despawn' && this.players.get(d.id)?.kind === 'remote') { this.players.remove(d.id); this.lastSeq.delete(d.id); }
    else if (m.type === 'state') { const p = this.players.get(m.from); if (p instanceof RemotePlayer && p.net.push({ seq: m.seq, t: this.clock(), x: d.x, y: d.y, z: d.z, yaw: d.yaw })) { p.pitch = d.pitch; p.move = d.move as any; p.combat = d.combat as any; p.weapon = d.weapon; } }
    else if (m.type === 'health' || m.type === 'team') {
      const p = this.players.get(d.id); if (!p || m.seq <= (this.lastSeq.get(m.type + d.id) ?? -1)) return;
      this.lastSeq.set(m.type + d.id, m.seq);
      if (m.type === 'team') p.team = d.team; else { p.hp = d.hp; p.armor = d.armor; p.alive = d.alive; }
    }
  }
}
export const matchNetworkState = (m: Match) => ({ state: m.state, mode: m.cfg.mode, time: m.time, teamScore: [...m.teamScore], winner: m.winner });

// ---- Salon (données seulement) ----
export type LobbyData = { id: string; name: string; mode: Match['cfg']['mode']; map: string; limit: number; host: string; status: 'waiting' | 'preparing' | 'starting' | 'finished'; members: { id: string; name: string; team: number }[] };
export function joinLobby(l: LobbyData, id: string, name: string) {
  if (l.status !== 'waiting' || l.members.length >= l.limit || l.members.some(p => p.id === id)) return false;
  const blue = l.members.filter(p => p.team === 0).length;
  l.members.push({ id, name, team: l.mode === 'ffa' ? l.members.reduce((n, p) => Math.max(n, p.team + 1), 0) : l.mode === 'surv' || blue * 2 <= l.members.length ? 0 : 1 });
  l.host ||= id; return true;
}
export function leaveLobby(l: LobbyData, id: string) { l.members = l.members.filter(p => p.id !== id); if (l.host === id) l.host = l.members[0]?.id ?? ''; }
