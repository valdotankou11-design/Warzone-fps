// Serveur autoritaire : rooms en mémoire, sans base de données. npm run server
import { createServer } from 'node:http';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { NET, NetworkSerializer as codec } from './net.ts';
import { Match, BASES } from './modes.ts';
import { weapons, BASE_WEAPONS } from './config.ts';
import { packOutfit, unpackOutfit } from './catalog.ts';
import { cleanTag } from './progression.ts';
const MODES: Record<string, number> = { ffa: 15, tdm: 30, dom: 150, ctf: 3 }; // score cible
const SPOTS = [[0, 34], [-33, 33], [33, 35], [-34, 2], [34, -16], [-12, -34], [4, -36], [16, 2]];
const rooms = new Map<string, any>(), fails = new Map<string, number[]>();
let seq = 0;
const send = (c: any, type: any, data: any) => c.ws.readyState === 1 && c.ws.send(codec.encode({ v: NET.version, type, seq: ++seq, t: Date.now(), from: 'srv', data }));
const fail = (c: any, text: string) => send(c, 'error', { code: 'refus', text });
const text = (v: unknown, n = 20) => String(v ?? '').replace(/[\x00-\x1f<>]/g, '').trim().slice(0, n);
const hash = (pw: string, salt: Buffer) => scryptSync(pw, salt, 32);
const setPassword = (r: any, pw: unknown) => { const p = text(pw, 40); r.salt = randomBytes(16); r.hash = p ? hash(p, r.salt) : null; };
const view = (r: any) => ({ code: r.code, name: r.name, mode: r.mode, map: 'Base', limit: r.limit, duration: r.duration, status: r.status, locked: r.locked, password: !!r.hash, tps: r.tps, host: r.host, hostName: r.members.get(r.host)?.name, members: [...r.members.values()].map((p: any) => ({ id: p.c.id, name: p.name, team: p.team, ready: p.ready, ping: p.c.ping, outfit: p.outfit, tag: p.tag })) });
const lobby = (r: any) => r.members.forEach((p: any) => send(p.c, 'room', { room: view(r), you: p.c.id }));
// sortie imposée (expulsion, expiration) : le client revient à la liste des rooms
const out = (c: any, reason: string) => send(c, 'bye', { reason });
const ping = (c: any) => { c.pinged = Date.now(); c.ws.ping(); };
function spawn(r: any, p: any) {
  const ffa = r.mode === 'ffa', enemies = [...r.members.values()].filter((o: any) => o !== p);
  const far = (s: number[]) => Math.min(99, ...enemies.map((o: any) => Math.hypot(o.x - s[0], o.z - s[1])));
  const [x, z] = ffa ? [...SPOTS].sort((a, b) => far(b) - far(a))[0] : [BASES[p.team].x + Math.random() * 4 - 2, BASES[p.team].z];
  Object.assign(p, { x, z, y: 0, hp: 100, safe: Date.now() + 2000, moved: Date.now() });
  const f = r.match.get(p.c.id); Object.assign(f, { x, z, alive: true });
  send(p.c, 'respawn', { x, z });
}
function leave(c: any) {
  const r = c.room; if (!r) return; c.room = null; r.members.delete(c.id); r.match?.leave(c.id);
  if (!r.members.size) return rooms.delete(r.code);
  if (r.host === c.id) r.host = r.members.keys().next().value; // le plus ancien devient hôte
  if (r.match && r.members.size < 2) { r.match = null; r.status = 'WAITING'; r.members.forEach((p: any) => fail(p.c, 'Partie terminée : plus assez de joueurs.')); }
  lobby(r);
}
function enter(c: any, r: any, name: string) {
  const teams = [...r.members.values()].map((p: any) => p.team);
  const team = r.mode === 'ffa' ? Math.max(-1, ...teams) + 1 : teams.filter(t => t === 0).length * 2 <= teams.length ? 0 : 1;
  c.room = r; r.members.set(c.id, { c, name, team, ready: false, outfit: packOutfit(unpackOutfit(null)), tag: cleanTag(null), x: 0, y: 0, z: 0, yaw: 0, crouch: false, hp: 100, weapon: weapons[0].name, wk: {} as Record<string, number>, cool: 0, safe: 0, moved: 0 });
  r.host ||= c.id; lobby(r);
}
function shoot(r: any, p: any, d: any) {
  const w = weapons.slice(0, BASE_WEAPONS).find(w => w.name === d.weapon), now = Date.now(), m: Match = r.match;
  if (!w || now < p.cool || !m.get(p.c.id)!.alive || ![d.yaw, d.pitch, d.max].every(Number.isFinite)) return;
  p.cool = now + w.rate * 900; p.safe = 0;
  r.members.forEach((o: any) => o !== p && send(o.c, 'shot', { from: p.c.id }));
  const dx = -Math.sin(d.yaw) * Math.cos(d.pitch), dy = Math.sin(d.pitch), dz = -Math.cos(d.yaw) * Math.cos(d.pitch), eye = p.y + (p.crouch ? 1.05 : 1.65);
  let hit: any, best = Math.min(w.range, d.max + .5), head = false;
  for (const o of r.members.values()) {
    const f = m.get(o.c.id)!; if (o === p || !f.alive || o.safe > now || !m.hostile(m.get(p.c.id)!, f)) continue;
    const flat = dx * dx + dz * dz, t = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (flat || 1), y = eye + dy * t - o.y;
    if (t > 0 && t < best && Math.hypot(p.x + dx * t - o.x, p.z + dz * t - o.z) < .5 && y > 0 && y < (o.crouch ? 1.35 : 1.95)) { best = t; hit = o; head = y > (o.crouch ? 1.05 : 1.5); }
  }
  if (!hit) return;
  hit.hp -= w.dmg * (w.pellets > 1 ? w.pellets * Math.max(.2, 1 - best / w.range) : head ? w.head : 1); m.hit(p.c.id, hit.c.id);
  if (hit.hp <= 0) { hit.hp = 0; m.kill(m.get(p.c.id), m.get(hit.c.id)!); p.wk[w.name] = (p.wk[w.name] ?? 0) + 1; }
}
function handle(c: any, type: string, d: any) {
  const r = c.room;
  if (type === 'list') return send(c, 'rooms', { list: [...rooms.values()].filter(r => r.pub).sort((a, b) => +(b.status === 'WAITING') - +(a.status === 'WAITING')).slice(0, 25).map(r => { const { members, code, ...v } = view(r); return { ...v, code, count: members.length }; }) });
  if (type === 'create') {
    if (r || rooms.size >= 100 || !Object.hasOwn(MODES, d.mode) || !text(d.name)) return fail(c, 'Création impossible.');
    const room: any = { code: randomBytes(5).toString('hex').toUpperCase(), name: text(d.room, 30) || 'Partie', mode: d.mode, limit: Math.max(2, Math.min(8, d.limit | 0 || 8)), duration: Math.max(60, Math.min(900, d.duration | 0 || 300)), pub: d.pub !== false, locked: false, tps: d.tps === true, status: 'WAITING', members: new Map(), host: '', used: Date.now() };
    setPassword(room, d.password); rooms.set(room.code, room); return enter(c, room, text(d.name));
  }
  if (type === 'join') {
    const now = Date.now(), tries = (fails.get(c.ip) ?? []).filter(t => now - t < 60000);
    if (tries.length >= 5) return fail(c, 'Trop de tentatives, réessayez dans une minute.');
    const room = rooms.get(text(d.code, 10).toUpperCase()), no = (m: string) => { fails.set(c.ip, [...tries, now]); fail(c, m); };
    if (r || !text(d.name)) return fail(c, 'Pseudo requis.');
    if (!room) return no('Room introuvable.');
    if (room.status !== 'WAITING') return fail(c, 'Partie déjà commencée.');
    if (room.locked) return fail(c, 'Room verrouillée.');
    if (room.members.size >= room.limit) return fail(c, 'Room complète.');
    if (room.hash && !timingSafeEqual(room.hash, hash(text(d.password, 40), room.salt))) return no('Mot de passe incorrect.');
    return enter(c, room, text(d.name));
  }
  if (!r) return;
  const p = r.members.get(c.id), host = r.host === c.id, playing = r.status === 'PLAYING' || r.status === 'COUNTDOWN';
  if (type === 'bye') leave(c);
  // apparence seulement : articles inconnus remplacés par la tenue réglementaire, aucun effet en combat
  else if (type === 'outfit') { const next = packOutfit(unpackOutfit(d.list)); if (next.join() !== p.outfit.join()) { p.outfit = next; lobby(r); } }
  // étiquette affichée seulement (grade et titre déclarés par le client) : valeurs inconnues écartées
  else if (type === 'tag') { const next = cleanTag(d.tag); if (JSON.stringify(next) !== JSON.stringify(p.tag)) { p.tag = next; lobby(r); } }
  else if (type === 'team' && !playing && r.mode !== 'ffa' && (d.id === c.id || host)) { const o = r.members.get(d.id); if (o) { o.team = d.team ? 1 : 0; o.ready = false; } lobby(r); }
  else if (type === 'ready' && !playing) { p.ready = d.on; lobby(r); }
  else if (type === 'kick' && host && d.id !== c.id) { const o = r.members.get(d.id); if (o) { out(o.c, 'Vous avez été expulsé de la room.'); leave(o.c); } }
  else if (type === 'set' && host && !playing) { if (typeof d.locked === 'boolean') r.locked = d.locked; if (typeof d.password === 'string') setPassword(r, d.password); lobby(r); }
  else if (type === 'start' && host && !playing) {
    const all = [...r.members.values()];
    if (all.length < 2 || (r.mode !== 'ffa' && new Set(all.map((p: any) => p.team)).size < 2)) return fail(c, 'Il faut deux joueurs, un par équipe au minimum.');
    if (all.some((q: any) => q.c.id !== r.host && !q.ready)) return fail(c, 'Tous les joueurs doivent être prêts.');
    r.match = new Match({ mode: r.mode, duration: r.duration, target: MODES[r.mode], bots: 0, difficulty: 2 }); r.match.fighters = [];
    for (const q of all) r.match.join(q.c.id, q.name).team = q.team;
    r.match.start(); r.status = 'COUNTDOWN'; all.forEach((q: any) => { q.wk = {}; spawn(r, q); }); lobby(r);
  } else if (type === 'state' && r.status === 'PLAYING') {
    const f = r.match.get(c.id), now = Date.now(), far = Math.hypot(d.x - p.x, d.z - p.z);
    if (!f.alive) return;
    if (far > NET.maxSpeed * (now - p.moved) / 1000 + 1 || Math.abs(d.x) > 39 || Math.abs(d.z) > 39) return send(c, 'respawn', { x: p.x, z: p.z });
    Object.assign(p, { x: d.x, y: Math.max(0, Math.min(6, d.y)), z: d.z, yaw: d.yaw, crouch: d.move === 'crouch', moved: now, weapon: weapons.slice(0, BASE_WEAPONS).some(w => w.name === d.weapon) ? d.weapon : p.weapon }); f.x = p.x; f.z = p.z;
  } else if (type === 'action' && r.status === 'PLAYING' && d.name === 'fire') shoot(r, p, d);
}
const http = createServer((_, res) => res.end('ok'));
new WebSocketServer({ server: http, maxPayload: NET.maxBytes, verifyClient: (i: any) => !process.env.ORIGIN || i.origin === process.env.ORIGIN }).on('connection', (ws: any, req) => {
  const c: any = { ws, id: randomBytes(8).toString('hex'), ip: (process.env.TRUST_PROXY && String(req.headers['x-forwarded-for'] ?? '').split(',').pop()?.trim()) || req.socket.remoteAddress, room: null, n: 0 };
  ws.alive = true; ws.on('pong', () => { ws.alive = true; c.ping = Math.min(9999, Date.now() - c.pinged); }); ping(c); ws.on('error', () => {});
  ws.on('message', (raw: Buffer) => {
    if (++c.n > 80) return ws.terminate(); // messages par seconde
    const m = codec.decode(raw.toString()); if (m) try { handle(c, m.type, m.data); } catch (e) { console.error(e); }
  });
  ws.on('close', () => leave(c));
  const rate = setInterval(() => c.n = 0, 1000); ws.on('close', () => clearInterval(rate));
}).on('listening', () => {});
let last = Date.now();
setInterval(() => {
  const now = Date.now(), dt = (now - last) / 1000; last = now;
  for (const r of rooms.values()) {
    if (!r.match) { if (now - r.used > 30 * 60000) { r.members.forEach((p: any) => { out(p.c, 'Room expirée.'); p.c.room = null; }); rooms.delete(r.code); } continue; }
    const m: Match = r.match; r.used = now; m.tick(dt);
    if (m.state === 'PLAYING' && r.status === 'COUNTDOWN') { r.status = 'PLAYING'; r.members.forEach((p: any) => p.moved = now); }
    for (const p of r.members.values()) { const f = m.get(p.c.id)!; if (!f.alive && f.respawn <= 0 && m.state === 'PLAYING') spawn(r, p); }
    const players = [...r.members.values()].map((p: any) => { const f = m.get(p.c.id)!; return { id: p.c.id, name: p.name, team: p.team, x: p.x, y: p.y, z: p.z, yaw: p.yaw, crouch: p.crouch, weapon: p.weapon, hp: p.hp, alive: f.alive, kills: f.kills, deaths: f.deaths, assists: f.assists, score: f.score, ping: p.c.ping, wk: p.wk }; });
    const match = { state: m.state, mode: r.mode, time: m.time, duration: r.duration, teamScore: m.teamScore, winner: m.winner, zones: m.zones, flags: m.flags };
    r.members.forEach((p: any) => send(p.c, 'snap', { players, match }));
    if (m.state === 'FINISHED') { r.match = null; r.status = 'WAITING'; r.members.forEach((p: any) => p.ready = false); lobby(r); }
  }
}, 1000 / NET.hz);
setInterval(() => rooms.forEach(r => { r.members.forEach((p: any) => { if (!p.c.ws.alive) return p.c.ws.terminate(); p.c.ws.alive = false; ping(p.c); }); if (r.status === 'WAITING') lobby(r); }), 10000);
http.listen(Number(process.env.PORT) || 8080, () => console.log('Serveur prêt'));
