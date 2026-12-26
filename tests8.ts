// Tests hors réseau : node --experimental-transform-types tests8.ts
import { Match } from './modes.ts';
import * as n from './net.ts';
const ok = (c: unknown, t: string) => console.log(c ? 'OK' : 'ÉCHEC', t);
const pm = new n.PlayerManager(), m = new Match({ mode: 'tdm', duration: 100, target: 9, bots: 3, difficulty: 2 });
pm.add(new n.LocalPlayer('p1', 'Vous')); pm.syncMatch(m);
let now = 1000; const net = new n.NetworkManager(pm, () => now), out: string[] = [];
const link: n.Transport = { send: r => out.push(r), onData: null, close() {} };
const msg = (type: any, data: any, seq = 1, from = 'srv', v = 1) => JSON.stringify({ v, type, seq, t: now, from, data });
net.connect(link, 'Vous'); link.onData!(msg('spawn', { id: 'r1', name: 'Ami', team: 1 }));
ok(new Set(pm.all.map(p => p.kind)).size === 3, 'local + IA + distant');
ok(!pm.add(new n.LocalPlayer('p2', 'x')), 'un seul joueur local');
ok(n.NetworkSerializer.decode(out[0])?.type === 'hello', 'aller-retour de sérialisation');
ok(['{', msg('state', { x: 'a' }), msg('bye', { reason: 'x' }, 1, 's', 9), msg('toString', {})].every(r => !n.NetworkSerializer.decode(r)), 'messages invalides rejetés');
const hack = n.NetworkSerializer.decode(msg('kill', { killer: 'r1', victim: 'p1' }, 1, 'r1'))!;
ok(!n.acceptFromClient(hack, 'r1'), 'élimination envoyée par un client refusée');
const i = new n.Interpolation(), o = { x: 0, y: 0, z: 0, yaw: 0 };
i.push({ seq: 2, t: 0, x: 0, y: 0, z: 0, yaw: 0 }); i.push({ seq: 3, t: 100, x: 2, y: 0, z: 0, yaw: 0 });
ok(!i.push({ seq: 1, t: 50, x: 9, y: 0, z: 0, yaw: 0 }), 'paquet en retard ignoré');
i.sample(150, o); ok(o.x === 1, 'interpolation');
now += 6000; net.connection.tick(now); ok(net.connection.state === 'reconnecting', 'perte détectée');
now += 10000; net.connection.tick(now); ok(net.connection.state === 'timeout', 'délai dépassé');
link.onData!(msg('despawn', { id: 'r1' })); ok(!pm.get('r1'), 'suppression distante');
const l: n.LobbyData = { id: 'l', name: 'l', mode: 'tdm', map: 'base', limit: 2, host: '', status: 'waiting', members: [] };
n.joinLobby(l, 'a', 'A'); n.joinLobby(l, 'b', 'B'); ok(!n.joinLobby(l, 'c', 'C') && l.members[0].team !== l.members[1].team, 'salon limité et équilibré');
n.leaveLobby(l, 'a'); ok(l.host === 'b', "changement d'hôte");
for (const mode of ['ffa', 'tdm', 'dom', 'ctf', 'surv'] as const) {
  const g = new Match({ mode, duration: 100, target: 9, bots: 3, difficulty: 2 }); g.start(); g.tick(4);
  const h = g.join('h', 'Humain'); g.tick(.1); g.leave('h'); g.tick(.1); ok(h && !g.get('h') && g.state === 'PLAYING', `${mode} : arrivée et départ`);
}
m.start(); m.tick(4); const [a, b, c] = m.fighters; m.hit(c.id, b.id); m.kill(a, b); ok(c.assists === 1 && a.kills === 1 && m.teamScore[0] === 1, 'assistance et score');
