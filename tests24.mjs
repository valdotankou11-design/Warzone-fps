// Serveur réel, plusieurs clients : propulsion arbitrée et repères d'équipe. Lancer le serveur sur 8080, puis node tests24.mjs
const wait = ms => new Promise(r => setTimeout(r, ms)), ok = (c, t) => { console.log(c ? 'OK' : 'ÉCHEC', t); if (!c) process.exitCode = 1; };
let n = 0;
async function client() {
  const ws = new WebSocket('ws://localhost:8080'), c = { got: {}, send(type, data = {}) { ws.send(JSON.stringify({ v: 1, type, seq: ++n, t: Date.now(), from: '', data })); }, close: () => ws.close() };
  ws.onmessage = e => { const m = JSON.parse(e.data); c.got[m.type] = m.data; };
  await new Promise(r => ws.onopen = r); return c;
}
const { newJet, boost, fly, groundOf, recharge } = await import('./thrust.ts');
const a = await client(), b = await client(), c = await client();
a.send('create', { name: 'A', room: 'Vol', mode: 'tdm', limit: 4 }); await wait(200);
const code = a.got.room.room.code;
b.send('join', { name: 'B', code, password: '' }); c.send('join', { name: 'C', code, password: '' }); await wait(250);
const ids = [a, b, c].map(x => x.got.room.you);
a.send('team', { id: ids[0], team: 0 }); a.send('team', { id: ids[1], team: 0 }); a.send('team', { id: ids[2], team: 1 }); await wait(200);
b.send('ready', { on: true }); c.send('ready', { on: true }); await wait(200);
a.send('start'); await wait(3700); ok(b.got.snap?.match.state === 'PLAYING', 'partie par équipes lancée');
const seen = () => b.got.snap.players.find(p => p.id === ids[0]);
const move = { yaw: 0, pitch: 0, move: 'jump', combat: 'idle', weapon: '' };

// vol honnête : deux impulsions verticales simulées avec la même physique que le jeu
const p = { x: a.got.respawn.x, z: a.got.respawn.z }, jet = newJet(), ground = groundOf([]);
let top = 0, flying = 0, counted = 0, pressed = 0;
delete a.got.correct;
const press = () => { a.send('state', { ...move, x: p.x, y: jet.y, z: p.z }); if (boost(jet, 0, 0)) { a.send('action', { name: 'boost', wx: 0, wz: 0 }); pressed++; } };
press();
for (let i = 1; i < 200 && (jet.air || i < 3); i++) {
  await wait(50); fly(jet, p, 0, 0, .05, ground); recharge(jet, .05);
  if (i === 12) press();
  a.send('state', { ...move, x: p.x, y: jet.y, z: p.z });
  const s = seen(); top = Math.max(top, s.y); if (s.fl) flying++; counted = Math.max(counted, s.bn);
}
await wait(250);
ok(pressed === 2 && counted === 2, `les deux impulsions sont vues par l’équipier (${counted})`);
ok(flying > 5 && top > 2.5, `vol visible à distance (hauteur max ${top.toFixed(1)} m)`);
ok(!a.got.correct, 'aucune correction pour un vol honnête');
ok(!seen().fl && seen().y < .1, 'atterrissage vu à distance');

// triche : hauteur inventée sans impulsion
await wait(300);
a.send('state', { ...move, x: p.x, y: 9, z: p.z }); await wait(300);
ok(!!a.got.correct && a.got.correct.y < 2, `hauteur inventée refusée (replacé à ${a.got.correct?.y.toFixed(2)} m)`);
ok(seen().y < 2, 'les autres ne voient pas la position refusée');
// triche : rafale d'impulsions
const before = seen().bn;
for (let i = 0; i < 12; i++) a.send('action', { name: 'boost', wx: 0, wz: 0 });
await wait(300); ok(seen().bn - before <= 1, `rafale d’impulsions limitée (${seen().bn - before})`);

// repères : équipe seulement, valeurs bornées
a.send('mark', { on: true, x: 12.5, z: -8, kind: 'attack' }); await wait(300);
const m = b.got.snap.marks?.[0];
ok(m?.x === 12.5 && m.z === -8 && m.kind === 'attack' && m.name === 'A', 'repère reçu par l’équipier, au bon endroit');
ok(c.got.snap.marks.length === 0, 'repère invisible pour l’adversaire');
ok(a.got.snap.marks.length === 0, 'son propre repère n’est pas renvoyé');
a.send('mark', { on: true, x: 999, z: 0, kind: 'inconnu' }); await wait(300);
ok(b.got.snap.marks[0].x === 39 && b.got.snap.marks[0].kind === 'point', 'position bornée et catégorie inconnue écartée');
a.send('mark', { on: false }); await wait(300); ok(b.got.snap.marks.length === 0, 'suppression synchronisée');
process.exit(process.exitCode ?? 0);
