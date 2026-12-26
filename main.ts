// Boucle de jeu, joueur, tir et HUD
import './style.css';
import * as THREE from 'three';
import { scene, solids, boxes, box } from './world';
import './terrain';
import './buildings';
import './vehicles';
import { bake, animateProps } from './props';
import { Enemy, free, noise } from './enemy';
import { createViewmodel } from './viewmodel';
import { hitmarker, feed } from './effects';
import { settings } from './settings';
import { Arsenal } from './arsenal';
import { input, touch, clearInput, bindControls } from './controls';
const $ = (id: string) => document.getElementById(id) as any;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.35 : 1.75)); document.body.prepend(renderer.domElement);
const cam = new THREE.PerspectiveCamera(75, 1, .05, 200); cam.rotation.order = 'YXZ'; scene.add(cam);
const resize = () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const view = createViewmodel(cam);
bake();
const supplies = [[-3, 30], [-18, -12]].map(([x, z]) => { box(x, z, 1.4, .8, 1, 0x3f5a2c); box(x, z, 1.42, .15, 1.02, 0xffc414, .35, false); return new THREE.Vector3(x, 0, z); });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

const guns = new Arsenal(), enemies = Array.from({ length: 7 }, (_, i) => new Enemy(i));
const pos = new THREE.Vector3(), ray = new THREE.Raycaster();
const grenades: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
let hp = 100, armor = 75, kills = 0, deaths = 0, nades = 2, time = 0, vy = 0, y = 0, respawn = 0, over = false, started = false;

let audio: AudioContext;
function sound(f: number, d = .12) {
  if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(30, t + d);
  g.gain.setValueAtTime(settings.vol * .4 + .0001, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(audio.destination); o.start(); o.stop(t + d);
}
function spawn() { pos.set(0, 0, 34); y = vy = 0; hp = 100; armor = 75; cam.rotation.set(0, 0, 0); }
function reset() { guns.reset(); kills = deaths = time = respawn = 0; nades = 2; over = false; started = true; enemies.forEach(e => e.spawn()); spawn(); }
function hurt(d: number) {
  if (respawn > 0) return; const a = Math.min(armor, d * .5); armor -= a; hp -= d - a; $('hurt').style.opacity = 1;
  if (hp <= 0) { deaths++; respawn = 5; if (deaths >= 5) end('DÉFAITE'); }
}
function damage(e: Enemy, d: number) { if (!e.hit(d, pos)) return; feed(`Vous ➤ ${e.kind} (${guns.w.name})`); if (++kills >= 15) end('VICTOIRE !'); }
function end(t: string) { over = true; document.exitPointerLock(); setPlaying(false); $('msg').textContent = `${t} ${kills} éliminations, ${deaths} morts`; $('play').textContent = 'REJOUER'; }
// matière touchée : couleur de l'éclat et son
function surface(m: any, py: number): [number, number] {
  if (py < .05) return [0xc9ad74, 90];
  const c = m.material?.color?.getHex();
  if ([0x9b6b32, 0x6d5138, 0x8a6a48].includes(c)) return [0x8a5a2a, 180];
  if ([0, 0x2f62a8, 0x9a4034, 0x3f7a55, 0x56633a, 0x66704a, 0x55643a].includes(c)) return [0xffd35a, 900];
  return [0xbbbbbb, 300];
}
function fire() {
  if (respawn > 0) return; const state = guns.fire(), g = guns.w;
  if (state === 'empty') { if (!reload()) { sound(1200, .03); guns.cool = .3; } return; }
  if (state !== 'shot') return;
  sound(g.name === 'Pistolet' ? 500 : 250);
  const s = g.spread * (input.aiming ? .3 : 1), targets = [...solids, ...enemies.filter(e => !e.dead).map(e => e.g)];
  for (let i = 0; i < g.pellets; i++) {
    ray.setFromCamera(new THREE.Vector2((Math.random() - .5) * s * 2, (Math.random() - .5) * s * 2), cam); ray.far = g.range;
    const h = ray.intersectObjects(targets, true)[0]; if (!h) continue;
    const e = h.object.userData.enemy as Enemy | undefined;
    if (e && !e.dead) { hitmarker(h.point.y > 1.5); damage(e, g.dmg * (h.point.y > 1.5 ? 2 : h.point.y < .8 ? .7 : 1)); }
    const [color, tone] = e ? [0xaa1111, 140] : surface(h.object, h.point.y);
    const p = box(h.point.x, h.point.z, .1, .1, .1, color, h.point.y - .05, false); setTimeout(() => p.removeFromParent(), 250);
    if (!i) setTimeout(() => sound(tone, .05), 40);
  }
  cam.rotation.x += g.recoil; view.shoot(); noise(pos.x, pos.z, 35);
}
function reload() { const ok = guns.reload(); if (ok) sound(120, .3); return ok; }
function throwNade() {
  if (!nades || respawn > 0) return; nades--; const m = box(pos.x, pos.z, .2, .2, .2, 0x2f4a22, cam.position.y, false);
  grenades.push({ m, t: 2, v: cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(16).add(new THREE.Vector3(0, 4, 0)) });
}
const nearSupply = () => supplies.some(s => Math.hypot(s.x - pos.x, s.z - pos.z) < 2.5);
function interact() { if (!nearSupply()) return; guns.refill(); nades = 2; armor = 75; feed('Ravitaillement effectué'); sound(700, .2); }
function look(dx: number, dy: number) {
  view.sway(dx, dy); const s = settings.sens * .001 * cam.fov / 75 * (input.aiming ? settings.ads : 1);
  cam.rotation.y -= dx * s; cam.rotation.x = THREE.MathUtils.clamp(cam.rotation.x - dy * s * (settings.invert ? -1 : 1), -1.5, 1.5);
}
function setPlaying(on: boolean) {
  input.playing = on; $('menu').style.display = on ? 'none' : 'flex'; document.body.classList.toggle('on', on); $('scope').style.display = 'none'; clearInput();
  if (!on && !over) { $('msg').textContent = 'Jeu en pause'; $('play').textContent = '▶ REPRENDRE'; }
}
$('play').onclick = () => {
  audio ??= new AudioContext(); if (over || !started) reset();
  if (!touch) return renderer.domElement.requestPointerLock();
  setPlaying(true); document.documentElement.requestFullscreen?.().then(() => (screen.orientation as any).lock?.('landscape')).catch(() => {});
};
document.addEventListener('pointerlockchange', () => setPlaying(!!document.pointerLockElement));
document.addEventListener('visibilitychange', () => { if (document.hidden && input.playing) setPlaying(false); });
bindControls(renderer.domElement, { look, fire, reload, nade: throwNade, interact, next: () => guns.select(guns.i + 1), select: n => guns.select(n), pause: () => setPlaying(false) });

// aide à la visée tactile
function assist(dt: number) {
  const aim = cam.getWorldDirection(new THREE.Vector3()); let best = .1, dir: THREE.Vector3 | null = null;
  for (const e of enemies) {
    if (e.dead) continue; const d = e.g.position.clone().setY(1.3).sub(cam.position), dist = d.length(), a = aim.angleTo(d.normalize());
    if (a >= best) continue; ray.set(cam.position, d); ray.far = dist;
    if (!ray.intersectObjects(solids, false).length) { best = a; dir = d; }
  }
  if (!dir) return; const k = Math.min(1, dt * 4), yaw = Math.atan2(-dir.x, -dir.z) - cam.rotation.y;
  cam.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * k; cam.rotation.x += (Math.asin(dir.y) - cam.rotation.x) * k;
}
const ctx = $('map').getContext('2d');
function hud() {
  const i = guns.i;
  $('top').textContent = `Vous ${kills}  |  ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}  |  Morts ${deaths}/5`;
  $('vit').textContent = `✚ ${Math.max(0, Math.ceil(hp))}  ⛨ ${Math.ceil(armor)}`;
  $('vit').style.background = `linear-gradient(90deg,#3fbf4a ${hp}%,#333 0) bottom/100% 5px no-repeat,#101722cc`;
  $('ammo').textContent = respawn > 0 ? `Réapparition : ${Math.ceil(respawn)}` : guns.reloading > 0 ? `Rechargement… ${guns.reloading.toFixed(1)} s` : `${guns.w.name}  ${guns.ammo[i]} / ${guns.res[i]}  G:${nades}`;
  $('use').style.visibility = nearSupply() ? 'visible' : 'hidden';
  $('hint').textContent = nearSupply() ? 'Ravitaillement : touche E' : !guns.ammo[i] && !guns.res[i] ? 'Plus de munitions' : '';
  document.body.classList.toggle('aim', input.aiming); $('run').classList.toggle('active', input.sprint);
  $('aim').classList.toggle('active', input.aiming); $('duck').classList.toggle('active', !!input.keys.KeyC);
  ctx.clearRect(0, 0, 150, 150);
  const dot = (x: number, z: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(72 + x * 1.8, 72 + z * 1.8, 5, 5); };
  for (const b of boxes) if (b.max.y > 2.5 && b.max.x - b.min.x < 20 && b.max.z - b.min.z < 20) { ctx.fillStyle = '#8886'; ctx.fillRect(75 + b.min.x * 1.8, 75 + b.min.z * 1.8, (b.max.x - b.min.x) * 1.8, (b.max.z - b.min.z) * 1.8); }
  for (const e of enemies) if (!e.dead && e.alert > 0) dot(e.g.position.x, e.g.position.z, '#f33');
  dot(pos.x, pos.z, '#3cf');
}
function update(dt: number) {
  time += dt; guns.tick(dt);
  if (respawn > 0 && (respawn -= dt) <= 0) spawn();
  const alive = respawn <= 0, k = input.keys, crouch = k.KeyC || k.ControlLeft;
  const f = +!!k.KeyW - +!!k.KeyS - input.jy, r = +!!k.KeyD - +!!k.KeyA + input.jx;
  const moving = alive && Math.hypot(f, r) > .1, sprint = moving && f > .3 && !crouch && !input.aiming && !input.firing && (k.ShiftLeft || input.sprint || input.jy < -.95);
  if (alive) {
    const a = cam.rotation.y, speed = dt * (crouch ? 2.5 : sprint ? 8 : 5) / Math.max(1, Math.hypot(f, r));
    const dx = (r * Math.cos(a) - f * Math.sin(a)) * speed, dz = (-f * Math.cos(a) - r * Math.sin(a)) * speed;
    if (free(pos.x + dx, pos.z, y)) pos.x += dx;
    if (free(pos.x, pos.z + dz, y)) pos.z += dz;
    let ground = 0;
    for (const b of boxes) if (pos.x > b.min.x - .3 && pos.x < b.max.x + .3 && pos.z > b.min.z - .3 && pos.z < b.max.z + .3 && b.max.y <= y + .36) ground = Math.max(ground, b.max.y);
    if (k.Space && y <= ground + .01) vy = 7;
    vy -= 20 * dt; y += vy * dt; if (y < ground) { y = ground; vy = 0; }
    if (input.firing && guns.i === 0) fire();
    if (!guns.ammo[guns.i] && guns.cool <= 0) reload();
  }
  cam.position.set(pos.x, y + (!alive ? .3 : crouch ? 1.05 : 1.65), pos.z);
  cam.fov += ((input.aiming ? guns.w.fov : sprint ? 82 : 75) - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix();
  if (touch && alive && (input.firing || input.aiming)) assist(dt);
  view.update(dt, guns.i, guns.w.len, input.aiming, moving ? (sprint ? 8 : 5) : .4, guns.reloading > 0, guns.switching / .35, sprint);
  const scoped = alive && input.aiming && guns.i === 2 && guns.reloading <= 0;
  cam.children.forEach(c => c.visible = alive && !scoped); $('scope').style.display = scoped ? 'block' : 'none';
  animateProps(time); cam.updateMatrixWorld();
  for (const e of enemies) e.update(dt, cam.position, alive, d => { sound(160, .08); if (d) hurt(d); });
  for (let i = grenades.length - 1; i >= 0; i--) {
    const n = grenades[i]; n.v.y -= 15 * dt;
    const next = n.m.position.clone().addScaledVector(n.v, dt);
    if (next.y < .1 || boxes.some(b => b.containsPoint(next))) n.v.multiplyScalar(-.35); else n.m.position.copy(next);
    if ((n.t -= dt) > 0) continue;
    for (const e of enemies) if (e.g.position.distanceTo(n.m.position) < 6) damage(e, 120);
    if (cam.position.distanceTo(n.m.position) < 5) hurt(60);
    sound(90, .6); noise(n.m.position.x, n.m.position.z, 45); n.m.removeFromParent(); grenades.splice(i, 1);
  }
  $('hurt').style.opacity = Math.max(0, +$('hurt').style.opacity - dt * 2);
}
spawn(); cam.position.set(0, 1.65, 34);
let last = performance.now();
renderer.setAnimationLoop((now: number) => {
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
  if (input.playing && !over) { update(dt); hud(); }
  renderer.render(scene, cam);
});
