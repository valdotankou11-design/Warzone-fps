// Test réel du serveur avec plusieurs clients WebSocket : lancer le serveur sur 8080, puis node tests9.mjs
const wait = ms => new Promise(r => setTimeout(r, ms)), ok = (c, t) => console.log(c ? 'OK' : 'ÉCHEC', t);
let n = 0;
async function client() {
  const ws = new WebSocket('ws://localhost:8080'), c = { got: {}, send(type, data = {}) { ws.send(JSON.stringify({ v: 1, type, seq: ++n, t: Date.now(), from: '', data })); }, close: () => ws.close() };
  ws.onmessage = e => { const m = JSON.parse(e.data); c.got[m.type] = m.data; };
  await new Promise(r => ws.onopen = r); return c;
}
const a = await client(), b = await client(), x = await client();
a.send('create', { name: 'A', room: 'Test', mode: 'ffa', password: 'secret', limit: 2 }); await wait(200);
const code = a.got.room.room.code;
x.send('list'); await wait(100); ok(x.got.rooms.list[0]?.password === true && !JSON.stringify(x.got.rooms).includes('secret'), 'liste publique sans mot de passe');
b.send('join', { name: 'B', code, password: 'faux' }); await wait(200); ok(b.got.error?.text === 'Mot de passe incorrect.', 'mauvais mot de passe');
a.send('set', { locked: true }); await wait(100); b.send('join', { name: 'B', code, password: 'secret' }); await wait(200); ok(b.got.error.text === 'Room verrouillée.', 'verrouillage');
a.send('set', { locked: false }); await wait(100); b.send('join', { name: 'B', code, password: 'secret' }); await wait(200); ok(a.got.room.room.members.length === 2, 'rejoindre par code, vu par l’hôte');
x.send('join', { name: 'X', code, password: 'secret' }); await wait(100); ok(x.got.error.text === 'Room complète.', 'room complète');
b.send('start'); await wait(100); ok(!a.got.respawn, 'lancement refusé à un invité');
a.send('start'); await wait(150); ok(a.got.error?.text === 'Tous les joueurs doivent être prêts.' && !a.got.respawn, 'lancement refusé tant que l’invité n’est pas prêt');
b.send('ready', { on: true }); await wait(150); ok(a.got.room.room.members.every(m => m.id === a.got.room.you || m.ready), 'statut prêt vu par l’hôte');
a.send('start'); await wait(3600); ok(a.got.snap?.match.state === 'PLAYING' && b.got.snap, 'match synchronisé');
x.send('join', { name: 'X', code, password: 'secret' }); await wait(100); ok(x.got.error.text === 'Partie déjà commencée.', 'partie commencée');
const A = () => a.got.respawn, B = () => b.got.respawn, move = { pitch: 0, yaw: 0, move: 'idle', combat: 'idle', weapon: '' };
a.send('state', { ...move, x: A().x + .3, y: 0, z: A().z }); await wait(150); const me = a.got.room.you;
ok(Math.abs(b.got.snap.players.find(p => p.id === me).x - A().x - .3) < .01, 'déplacement vu par l’autre');
const { weapons } = await import('./config.ts'); await wait(2000);
const pa = b.got.snap.players.find(p => p.id === me), pb = { x: B().x, z: B().z };
while (Math.hypot(pb.x - pa.x, pb.z - pa.z) > 10) { const d = Math.hypot(pa.x - pb.x, pa.z - pb.z); pb.x += (pa.x - pb.x) / d * 2; pb.z += (pa.z - pb.z) / d * 2; b.send('state', { ...move, x: pb.x, y: 0, z: pb.z }); await wait(250); }
const yaw = Math.atan2(-(pb.x - pa.x), -(pb.z - pa.z));
for (let i = 0; i < 12; i++) { a.send('action', { name: 'fire', yaw, pitch: -.0, max: 200, weapon: weapons[0].name }); await wait(250); }
const vb = b.got.snap.players.find(p => p.id !== me), va = b.got.snap.players.find(p => p.id === me);
ok(vb.hp < 100 || vb.deaths > 0, `dégâts serveur (distance ${Math.hypot(pb.x - pa.x, pb.z - pa.z).toFixed(0)} m, PV ${vb.hp}, éliminations ${va.kills})`);
a.close(); await wait(300); ok(b.got.room.room.host === b.got.room.you, 'transfert d’hôte');
b.send('bye', { reason: 'q' }); await wait(200); x.send('list'); await wait(100); ok(x.got.rooms.list.length === 0, 'room vide supprimée');
process.exit(0);
